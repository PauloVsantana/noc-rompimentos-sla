import { NextResponse } from "next/server";
import { DEMO, demoRanking } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";
import { getOperatorName } from "@/lib/operators-map";

// IDs dos assuntos de Infra Rompimentos
const INFRA_ROMPIMENTOS_IDS = [213, 835, 836, 833, 746, 212, 211];

interface TecnicoRankingRow extends RowDataPacket {
  funcionario: string;
  total_finalizados: number;
}

interface AssuntoRankingRow extends RowDataPacket {
  assunto: string;
  total: number;
}

interface OperatorOSRow extends RowDataPacket {
  id_usuarios: string;
  funcionario: string;
  total_os: number;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (DEMO) return NextResponse.json(demoRanking(startDate, endDate));

    // Usar datas do parametro ou ultimos 30 dias
    let dateFilter = "AND su_oss_chamado.data_fechamento >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
    let dateFilterAbertura = "AND su_oss_chamado.data_abertura >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
    
    if (startDate && endDate) {
      dateFilter = "AND su_oss_chamado.data_fechamento >= ? AND su_oss_chamado.data_fechamento <= ?";
      dateFilterAbertura = "AND su_oss_chamado.data_abertura >= ? AND su_oss_chamado.data_abertura <= ?";
    }

    const idsPlaceholder = INFRA_ROMPIMENTOS_IDS.join(",");
    // Datas vão como parâmetros da query (nunca concatenadas no SQL)
    const datas = startDate && endDate ? [startDate, endDate] : [];

    // Ranking de tecnicos por chamados de infra rompimentos finalizados
    const [tecnicosRows] = await pool.execute<TecnicoRankingRow[]>(
      `SELECT 
        funcionarios.funcionario as funcionario,
        COUNT(su_oss_chamado.id) as total_finalizados
      FROM su_oss_chamado
      LEFT JOIN funcionarios ON su_oss_chamado.id_tecnico = funcionarios.id
      WHERE su_oss_chamado.data_fechamento IS NOT NULL
        ${dateFilter}
        AND su_oss_chamado.status = 'F'
        AND su_oss_chamado.id_assunto IN (${idsPlaceholder})
        AND funcionarios.funcionario IS NOT NULL
      GROUP BY funcionarios.id, funcionarios.funcionario
      ORDER BY total_finalizados DESC
      LIMIT 10`,
      datas
    );

    // Ranking de assuntos de infra rompimentos
    const [assuntosRows] = await pool.execute<AssuntoRankingRow[]>(
      `SELECT 
        su_oss_assunto.assunto as assunto,
        COUNT(*) as total
      FROM su_oss_chamado
      LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
      WHERE su_oss_chamado.id_assunto IN (${idsPlaceholder})
        ${dateFilterAbertura}
        AND su_oss_assunto.assunto IS NOT NULL
      GROUP BY su_oss_assunto.id, su_oss_assunto.assunto
      ORDER BY total DESC
      LIMIT 10`,
      datas
    );

    // Ranking de O.S. abertas por operador (usando su_oss_chamado_mensagem para pegar o id_operador correto)
    // Filtrar apenas O.S. de infra rompimentos pelos IDs de assunto
    const dateFilterMensagem = startDate && endDate 
      ? "AND su_oss_chamado_mensagem_su_oss_chamado.data_abertura BETWEEN CONCAT(?, ' 00:00:00') AND ?"
      : `AND su_oss_chamado_mensagem_su_oss_chamado.data_abertura >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
    
    const [operatorsRows] = await pool.execute<OperatorOSRow[]>(
      `SELECT 
        su_oss_chamado_mensagem.id_operador as id_usuarios,
        COUNT(DISTINCT su_oss_chamado_mensagem_su_oss_chamado.id) as total_os
      FROM su_oss_chamado_mensagem
      LEFT JOIN su_oss_chamado su_oss_chamado_mensagem_su_oss_chamado ON su_oss_chamado_mensagem.id_chamado = su_oss_chamado_mensagem_su_oss_chamado.id
      WHERE su_oss_chamado_mensagem.id_evento = '1'
        AND su_oss_chamado_mensagem_su_oss_chamado.id_assunto IN (${idsPlaceholder})
        ${dateFilterMensagem}
        AND su_oss_chamado_mensagem.id_operador IS NOT NULL
      GROUP BY su_oss_chamado_mensagem.id_operador
      ORDER BY total_os DESC
      LIMIT 10`,
      datas
    );

    return NextResponse.json({
      rankingTecnicos: tecnicosRows.map((row) => ({
        nome: row.funcionario || "Desconhecido",
        total: row.total_finalizados,
      })),
      rankingAssuntos: assuntosRows.map((row) => ({
        assunto: row.assunto || "Sem assunto",
        total: row.total,
      })),
      rankingOperadores: operatorsRows.map((row) => ({
        nome: getOperatorName(row.id_usuarios),
        id: row.id_usuarios,
        total: row.total_os,
      })),
    });
  } catch (error) {
    console.error("Erro ao buscar rankings:", error);
    return NextResponse.json(
      { error: "Erro ao buscar rankings" },
      { status: 500 }
    );
  }
}
