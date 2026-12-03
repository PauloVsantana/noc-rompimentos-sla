import { NextResponse } from "next/server";
import { DEMO, demoSla } from "@/lib/demo";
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

interface ChamadoRow extends RowDataPacket {
  id_assunto: string;
  assunto_nome: string;
  data_abertura: string;
  data_fechamento: string | null;
}

export async function GET(request: Request) {
  if (DEMO) {
    const sp = new URL(request.url).searchParams;
    return NextResponse.json(demoSla(sp.get("startDate"), sp.get("endDate")));
  }
  const connection = await pool.getConnection();
  
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Query para buscar chamados dos assuntos específicos
    const assuntoIds = Object.keys(SLA_CONFIG);
    const placeholders = assuntoIds.map(() => "?").join(",");

    // Buscar nomes dos assuntos primeiro (independente de ter chamados)
    const [assuntosRows] = await connection.query<RowDataPacket[]>(
      `SELECT id, assunto FROM su_oss_assunto WHERE id IN (${placeholders})`,
      assuntoIds
    );
    
    // Criar mapa de nomes de assuntos
    const assuntosMap: Record<string, string> = {};
    assuntosRows.forEach((row: any) => {
      assuntosMap[row.id.toString()] = row.assunto;
    });

    let query = `
      SELECT 
        su_oss_chamado.id_assunto,
        su_oss_assunto.assunto as assunto_nome,
        su_oss_chamado.data_abertura,
        su_oss_chamado.data_fechamento
      FROM su_oss_chamado
      LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
      WHERE su_oss_assunto.id IN (${placeholders})
        AND su_oss_chamado.status = 'F'
        AND su_oss_chamado.data_fechamento IS NOT NULL
        AND HOUR(su_oss_chamado.data_abertura) < 22
    `;

    const queryParams: any[] = [...assuntoIds];

    // Adicionar filtro de data se fornecido
    if (startDate && endDate) {
      query += ` AND su_oss_chamado.data_abertura BETWEEN ? AND ?`;
      queryParams.push(startDate, endDate);
    }

    query += ` ORDER BY su_oss_chamado.data_abertura DESC`;

    const [rows] = await connection.query<ChamadoRow[]>(query, queryParams);

    // Processar os dados para calcular SLA
    const slaData = assuntoIds.map((assuntoId) => {
      const assuntoChamados = rows.filter(
        (row) => row.id_assunto.toString() === assuntoId
      );

      const slaHours = SLA_CONFIG[assuntoId];
      const slaMilliseconds = slaHours * 60 * 60 * 1000;

      let dentroDoSla = 0;
      let foraDaSla = 0;

      let totalTempoHoras = 0;

      assuntoChamados.forEach((chamado) => {
        const abertura = new Date(chamado.data_abertura).getTime();
        const fechamento = chamado.data_fechamento
          ? new Date(chamado.data_fechamento).getTime()
          : Date.now();

        const tempoDecorrido = fechamento - abertura;
        const tempoEmHoras = tempoDecorrido / (60 * 60 * 1000);
        totalTempoHoras += tempoEmHoras;

        if (tempoDecorrido <= slaMilliseconds) {
          dentroDoSla++;
        } else {
          foraDaSla++;
        }
      });

      const total = dentroDoSla + foraDaSla;
      const percentualCumprimento = total > 0 ? (dentroDoSla / total) * 100 : 0;
      const slaMediaHoras = total > 0 ? totalTempoHoras / total : 0;

      // Calcular pontuação de eficiência baseada no tempo médio
      // Eficiência em 6h - 10 pontos
      // Eficiência em 8h - 5 pontos
      // Eficiência >= 9h - 0 pontos
      let pontuacaoEficiencia = 0;
      if (slaMediaHoras <= 6) {
        pontuacaoEficiencia = 10;
      } else if (slaMediaHoras <= 8) {
        pontuacaoEficiencia = 5;
      } else {
        pontuacaoEficiencia = 0;
      }

      return {
        assuntoId,
        assuntoNome:
          assuntoChamados[0]?.assunto_nome || assuntosMap[assuntoId] || `Assunto ${assuntoId}`,
        slaHoras: slaHours,
        total,
        dentroDoSla,
        foraDaSla,
        percentualCumprimento: Math.round(percentualCumprimento * 100) / 100,
        slaMediaHoras: Math.round(slaMediaHoras * 100) / 100,
        pontuacaoEficiencia,
      };
    });

    return NextResponse.json(slaData);
  } catch (error) {
    console.error("Erro ao buscar dados de SLA:", error);
    return NextResponse.json(
      { error: "Erro ao buscar dados de SLA" },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
