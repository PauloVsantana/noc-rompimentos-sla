import { NextResponse } from "next/server";
import { DEMO, buscarPorIdOuProtocolo, demoChamado } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

interface ChamadoRow extends RowDataPacket {
  su_oss_chamado_id: number;
  su_oss_chamado_protocolo: string | null;
  su_oss_chamado_data_abertura: string;
  su_oss_chamado_data_agenda: string | null;
  su_oss_chamado_data_fechamento: string | null;
  su_oss_chamado_su_oss_assunto_assunto: string;
  su_oss_chamado_funcionarios_funcionario: string | null;
  su_oss_chamado_status: string;
  su_oss_chamado_cliente_razao: string | null;
  su_oss_chamado_cidade_nome: string | null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ protocolo: string }> }
) {
  try {
    const { protocolo } = await params;

    if (DEMO) {
      const os = buscarPorIdOuProtocolo(protocolo);
      return os
        ? NextResponse.json(demoChamado(os))
        : NextResponse.json({ error: "Chamado nao encontrado" }, { status: 404 });
    }

    // Buscar informacoes do chamado pelo ID ou pelo protocolo
    const [chamadoRows] = await pool.execute<ChamadoRow[]>(
      `SELECT 
        su_oss_chamado.id as su_oss_chamado_id,
        su_oss_chamado.protocolo as su_oss_chamado_protocolo,
        DATE_FORMAT(su_oss_chamado.data_abertura, "%d/%m/%Y %H:%i:%s") as su_oss_chamado_data_abertura,
        DATE_FORMAT(su_oss_chamado.data_agenda, "%d/%m/%Y %H:%i:%s") as su_oss_chamado_data_agenda,
        DATE_FORMAT(su_oss_chamado.data_fechamento, "%d/%m/%Y %H:%i:%s") as su_oss_chamado_data_fechamento,
        su_oss_chamado_su_oss_assunto.assunto as su_oss_chamado_su_oss_assunto_assunto,
        su_oss_chamado_funcionarios.funcionario as su_oss_chamado_funcionarios_funcionario,
        su_oss_chamado.status as su_oss_chamado_status,
        su_oss_chamado_cliente.razao as su_oss_chamado_cliente_razao,
        su_oss_chamado_cidade.nome as su_oss_chamado_cidade_nome
      FROM su_oss_chamado
      LEFT JOIN su_oss_assunto su_oss_chamado_su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_chamado_su_oss_assunto.id
      LEFT JOIN funcionarios su_oss_chamado_funcionarios ON su_oss_chamado.id_tecnico = su_oss_chamado_funcionarios.id
      LEFT JOIN cliente su_oss_chamado_cliente ON su_oss_chamado.id_cliente = su_oss_chamado_cliente.id
      LEFT JOIN cidade su_oss_chamado_cidade ON su_oss_chamado.id_cidade = su_oss_chamado_cidade.id
      WHERE su_oss_chamado.id = ? OR su_oss_chamado.protocolo = ?`,
      [protocolo, protocolo]
    );

    if (chamadoRows.length === 0) {
      return NextResponse.json(
        { error: "Chamado nao encontrado" },
        { status: 404 }
      );
    }

    const chamado = chamadoRows[0];

    return NextResponse.json({
      chamado: {
        id: chamado.su_oss_chamado_id,
        protocolo: chamado.su_oss_chamado_protocolo,
        dataAbertura: chamado.su_oss_chamado_data_abertura,
        dataAgenda: chamado.su_oss_chamado_data_agenda,
        dataFechamento: chamado.su_oss_chamado_data_fechamento,
        assunto: chamado.su_oss_chamado_su_oss_assunto_assunto,
        funcionario: chamado.su_oss_chamado_funcionarios_funcionario,
        status: chamado.su_oss_chamado_status,
        cliente: chamado.su_oss_chamado_cliente_razao,
        cidade: chamado.su_oss_chamado_cidade_nome,
      },
    });
  } catch (error) {
    console.error("Erro ao buscar chamado:", error);
    return NextResponse.json(
      { error: "Erro ao buscar dados do chamado" },
      { status: 500 }
    );
  }
}
