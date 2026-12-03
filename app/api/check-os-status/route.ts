import { NextResponse } from "next/server";
import { DEMO, buscarPorIdOuProtocolo, statusOS } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

interface OSStatusRow extends RowDataPacket {
  id: number;
  protocolo: string | null;
  data_fechamento: string | null;
  data_fechamento_fmt: string | null;
  status: string;
}

function isOSClosed(dataFechamento: unknown): boolean {
  // O driver mysql2 pode retornar DATETIME como Date, string ou null.
  // Normalizamos para string antes de qualquer verificacao.
  if (dataFechamento == null) return false;

  // Date valido => O.S. fechada.
  if (dataFechamento instanceof Date) {
    return !Number.isNaN(dataFechamento.getTime());
  }

  const value = String(dataFechamento).trim();

  // Datas invalidas como "0000-00-00" ou "00/00/0000" significam que esta aberta.
  const isInvalidDate =
    value === "" ||
    value.includes("0000-00-00") ||
    value.includes("00/00/0000");
  return !isInvalidDate;
}

// No IXC o status "F" indica O.S. Finalizada. Tratamos como fechada mesmo
// que a data_fechamento ainda nao esteja preenchida no momento da consulta.
function isOSClosedByStatus(status: unknown): boolean {
  if (status == null) return false;
  return String(status).trim().toUpperCase() === "F";
}

// O.S. considerada fechada quando tem data de fechamento valida OU status "F".
function isClosed(dataFechamento: unknown, status: unknown): boolean {
  return isOSClosed(dataFechamento) || isOSClosedByStatus(status);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const protocolo = searchParams.get("protocolo");

    if (!protocolo) {
      return NextResponse.json(
        { error: "Protocolo e obrigatorio" },
        { status: 400 }
      );
    }

    if (DEMO) {
      const os = buscarPorIdOuProtocolo(protocolo);
      if (!os) return NextResponse.json({ error: "O.S. nao encontrada" }, { status: 404 });
      return NextResponse.json({ id: os.id, protocolo: os.protocolo, ...statusOS(os) });
    }

    // Buscar status da O.S. pelo ID ou protocolo
    const [rows] = await pool.execute<OSStatusRow[]>(
      `SELECT 
        su_oss_chamado.id,
        su_oss_chamado.protocolo,
        DATE_FORMAT(su_oss_chamado.data_fechamento, '%d/%m/%Y %H:%i:%s') AS data_fechamento_fmt,
        su_oss_chamado.status
      FROM su_oss_chamado
      WHERE su_oss_chamado.id = ? OR su_oss_chamado.protocolo = ?`,
      [protocolo, protocolo]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "O.S. nao encontrada" },
        { status: 404 }
      );
    }

    const os = rows[0];
    const closed = isClosed(os.data_fechamento_fmt, os.status);

    return NextResponse.json({
      id: os.id,
      protocolo: os.protocolo,
      status: os.status,
      isClosed: closed,
      dataFechamento: closed ? os.data_fechamento_fmt : null,
    });
  } catch (error) {
    console.error("Erro ao verificar status da O.S.:", error);
    return NextResponse.json(
      { error: "Erro ao verificar status" },
      { status: 500 }
    );
  }
}

// Verificacao em LOTE: recebe varios protocolos e retorna o status de cada um
// numa unica query/conexao MySQL, em vez de uma requisicao por card.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const protocolos: string[] = Array.isArray(body?.protocolos)
      ? body.protocolos.filter(
          (p: unknown): p is string => typeof p === "string" && p.length > 0
        )
      : [];

    if (protocolos.length === 0) {
      return NextResponse.json({ statuses: {} });
    }

    if (DEMO) {
      const statuses: Record<string, ReturnType<typeof statusOS>> = {};
      for (const p of protocolos) {
        const os = buscarPorIdOuProtocolo(p);
        if (os) statuses[p] = statusOS(os);
      }
      return NextResponse.json({ statuses });
    }

    // Remove duplicados e monta placeholders para a query parametrizada.
    const unique = Array.from(new Set(protocolos));
    const placeholders = unique.map(() => "?").join(", ");

    const [rows] = await pool.execute<OSStatusRow[]>(
      `SELECT 
        su_oss_chamado.id,
        su_oss_chamado.protocolo,
        DATE_FORMAT(su_oss_chamado.data_fechamento, '%d/%m/%Y %H:%i:%s') AS data_fechamento_fmt,
        su_oss_chamado.status
      FROM su_oss_chamado
      WHERE su_oss_chamado.id IN (${placeholders})
         OR su_oss_chamado.protocolo IN (${placeholders})`,
      [...unique, ...unique]
    );

    // Mapeia status por protocolo e por id (a busca aceita ambos).
    const statuses: Record<
      string,
      { isClosed: boolean; status: string; dataFechamento: string | null }
    > = {};
    for (const os of rows) {
      const closed = isClosed(os.data_fechamento_fmt, os.status);
      const info = {
        isClosed: closed,
        status: os.status,
        dataFechamento: closed ? os.data_fechamento_fmt : null,
      };
      if (os.protocolo) statuses[String(os.protocolo)] = info;
      if (os.id != null) statuses[String(os.id)] = info;
    }

    return NextResponse.json({ statuses });
  } catch (error) {
    console.error("Erro ao verificar status das O.S. em lote:", error);
    return NextResponse.json(
      { error: "Erro ao verificar status" },
      { status: 500 }
    );
  }
}
