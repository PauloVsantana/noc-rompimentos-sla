import { NextResponse } from "next/server";
import { DEMO, demoSlaDetalhes } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2/promise";

// Mapeamento de assuntos com seus respectivos SLAs em horas
const SLA_CONFIG: Record<string, number> = {
  "213": 5,
  "835": 4,
  "836": 4,
  "833": 4,
  "746": 24,
  "212": 5,
  "211": 5,
};

interface ChamadoDetailRow extends RowDataPacket {
  id: number;
  data_abertura: string;
  data_fechamento: string | null;
  assunto: string;
  tecnico: string | null;
  id_assunto: string;
}

export async function GET(request: Request) {
  if (DEMO) {
    const sp = new URL(request.url).searchParams;
    const assuntoId = sp.get("assuntoId");
    if (!assuntoId) return NextResponse.json({ error: "assuntoId é obrigatório" }, { status: 400 });
    return NextResponse.json(demoSlaDetalhes(assuntoId, sp.get("startDate"), sp.get("endDate"), sp.get("filter")));
  }
  const connection = await pool.getConnection();
  
  try {
    const { searchParams } = new URL(request.url);
    const assuntoId = searchParams.get("assuntoId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const filter = searchParams.get("filter"); // "all" | "onTime" | "late"

    if (!assuntoId) {
      return NextResponse.json(
        { error: "assuntoId é obrigatório" },
        { status: 400 }
      );
    }

    let query = `
      SELECT 
        su_oss_chamado.id,
        DATE_FORMAT(su_oss_chamado.data_abertura, "%d/%m/%Y %H:%i:%s") as data_abertura,
        DATE_FORMAT(su_oss_chamado.data_fechamento, "%d/%m/%Y %H:%i:%s") as data_fechamento,
        su_oss_chamado.data_abertura as data_abertura_raw,
        su_oss_chamado.data_fechamento as data_fechamento_raw,
        su_oss_assunto.assunto,
        funcionarios.funcionario as tecnico,
        su_oss_chamado.id_assunto
      FROM su_oss_chamado
      LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
      LEFT JOIN funcionarios ON su_oss_chamado.id_tecnico = funcionarios.id
      WHERE su_oss_assunto.id = ?
        AND su_oss_chamado.status = 'F'
        AND su_oss_chamado.data_fechamento IS NOT NULL
        AND HOUR(su_oss_chamado.data_abertura) < 22
    `;

    const queryParams: any[] = [assuntoId];

    // Adicionar filtro de data se fornecido
    if (startDate && endDate) {
      query += ` AND DATE(su_oss_chamado.data_abertura) BETWEEN ? AND ?`;
      queryParams.push(startDate, endDate);
    }

    query += ` ORDER BY su_oss_chamado.data_abertura DESC`;

    const [rows] = await connection.query<ChamadoDetailRow[]>(query, queryParams);

    const slaHoras = SLA_CONFIG[assuntoId] || 4;
    const slaMilliseconds = slaHoras * 60 * 60 * 1000;

    // Processar cada chamado e calcular o tempo de SLA
    const processedRows = rows.map((row: any) => {
      const abertura = new Date(row.data_abertura_raw).getTime();
      const fechamento = new Date(row.data_fechamento_raw).getTime();
      const tempoDecorrido = fechamento - abertura;
      const tempoDecorridoHoras = tempoDecorrido / (1000 * 60 * 60);
      
      const dentroDoSla = tempoDecorrido <= slaMilliseconds;
      
      // Calcular quanto tempo estourou (em horas)
      let horasEstouradas = 0;
      if (!dentroDoSla) {
        horasEstouradas = tempoDecorridoHoras - slaHoras;
      }

      return {
        id: row.id,
        dataAbertura: row.data_abertura,
        dataFechamento: row.data_fechamento,
        assunto: row.assunto,
        tecnico: row.tecnico || "Não informado",
        tempoDecorridoHoras: Math.round(tempoDecorridoHoras * 100) / 100,
        dentroDoSla,
        horasEstouradas: Math.round(horasEstouradas * 100) / 100,
        slaHoras,
      };
    });

    // Filtrar por status se necessário
    let filteredRows = processedRows;
    if (filter === "onTime") {
      filteredRows = processedRows.filter((row) => row.dentroDoSla);
    } else if (filter === "late") {
      filteredRows = processedRows.filter((row) => !row.dentroDoSla);
    }

    return NextResponse.json({
      assuntoId,
      slaHoras,
      chamados: filteredRows,
      total: filteredRows.length,
    });
  } catch (error) {
    console.error("Erro ao buscar detalhes de SLA:", error);
    return NextResponse.json(
      { error: "Erro ao buscar detalhes de SLA" },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
