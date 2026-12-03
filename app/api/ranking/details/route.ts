import { NextResponse } from "next/server";
import { DEMO, demoRankingDetalhes } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

// IDs dos assuntos de Infra Rompimentos
const INFRA_ROMPIMENTOS_IDS = [213, 835, 836, 833, 746, 212, 211];

interface OSDetailRow extends RowDataPacket {
  id: number;
  funcionario: string;
  assunto: string;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const type = searchParams.get("type"); // 'tecnico', 'assunto', 'operador'
    const filterValue = searchParams.get("filter"); // nome do tecnico, assunto ou id do operador

    if (!type || !filterValue) {
      return NextResponse.json(
        { error: "Parametros obrigatorios: type e filter" },
        { status: 400 }
      );
    }

    if (DEMO) return NextResponse.json(demoRankingDetalhes(type, filterValue, startDate, endDate));

    const idsPlaceholder = INFRA_ROMPIMENTOS_IDS.join(",");
    // Datas vão como parâmetros da query (nunca concatenadas no SQL)
    const datas = startDate && endDate ? [startDate, endDate] : [];
    
    // Filtro de data para abertura
    let dateFilterAbertura = "AND su_oss_chamado.data_abertura >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
    let dateFilterFechamento = "AND su_oss_chamado.data_fechamento >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
    
    if (startDate && endDate) {
      dateFilterAbertura = "AND su_oss_chamado.data_abertura >= ? AND su_oss_chamado.data_abertura <= ?";
      dateFilterFechamento = "AND su_oss_chamado.data_fechamento >= ? AND su_oss_chamado.data_fechamento <= ?";
    }

    let query = "";
    let params: string[] = [];

    if (type === "tecnico") {
      // Buscar O.S. finalizadas pelo tecnico
      query = `
        SELECT 
          su_oss_chamado.id as id,
          funcionarios.funcionario as funcionario,
          su_oss_assunto.assunto as assunto
        FROM su_oss_chamado
        LEFT JOIN funcionarios ON su_oss_chamado.id_tecnico = funcionarios.id
        LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
        WHERE su_oss_chamado.data_fechamento IS NOT NULL
          ${dateFilterFechamento}
          AND su_oss_chamado.status = 'F'
          AND su_oss_chamado.id_assunto IN (${idsPlaceholder})
          AND funcionarios.funcionario = ?
        ORDER BY su_oss_chamado.id DESC
        LIMIT 100
      `;
      params = [...datas, filterValue];
    } else if (type === "assunto") {
      // Buscar O.S. por assunto
      query = `
        SELECT 
          su_oss_chamado.id as id,
          funcionarios.funcionario as funcionario,
          su_oss_assunto.assunto as assunto
        FROM su_oss_chamado
        LEFT JOIN funcionarios ON su_oss_chamado.id_tecnico = funcionarios.id
        LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
        WHERE su_oss_chamado.id_assunto IN (${idsPlaceholder})
          ${dateFilterAbertura}
          AND su_oss_assunto.assunto = ?
        ORDER BY su_oss_chamado.id DESC
        LIMIT 100
      `;
      params = [...datas, filterValue];
    } else if (type === "operador") {
      // Buscar O.S. abertas pelo operador (usando su_oss_chamado_mensagem para filtrar pelo id_operador)
      let dateFilterMensagem = "AND su_oss_chamado_mensagem_su_oss_chamado.data_abertura >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
      if (startDate && endDate) {
        dateFilterMensagem = "AND su_oss_chamado_mensagem_su_oss_chamado.data_abertura >= ? AND su_oss_chamado_mensagem_su_oss_chamado.data_abertura <= ?";
      }
      
      query = `
        SELECT DISTINCT
          su_oss_chamado_mensagem_su_oss_chamado.id as id,
          funcionarios.funcionario as funcionario,
          su_oss_assunto.assunto as assunto
        FROM su_oss_chamado_mensagem
        LEFT JOIN su_oss_chamado su_oss_chamado_mensagem_su_oss_chamado ON su_oss_chamado_mensagem.id_chamado = su_oss_chamado_mensagem_su_oss_chamado.id
        LEFT JOIN funcionarios ON su_oss_chamado_mensagem_su_oss_chamado.id_tecnico = funcionarios.id
        LEFT JOIN su_oss_assunto ON su_oss_chamado_mensagem_su_oss_chamado.id_assunto = su_oss_assunto.id
        WHERE su_oss_chamado_mensagem.id_evento = '1'
          AND su_oss_chamado_mensagem_su_oss_chamado.id_assunto IN (${idsPlaceholder})
          ${dateFilterMensagem}
          AND su_oss_chamado_mensagem.id_operador = ?
        ORDER BY su_oss_chamado_mensagem_su_oss_chamado.id DESC
        LIMIT 100
      `;
      params = [...datas, filterValue];
    } else {
      return NextResponse.json(
        { error: "Tipo invalido. Use: tecnico, assunto ou operador" },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute<OSDetailRow[]>(query, params);

    return NextResponse.json({
      items: rows.map((row) => ({
        id: row.id,
        tecnico: row.funcionario || "Nao atribuido",
        assunto: row.assunto || "Sem assunto",
      })),
    });
  } catch (error) {
    console.error("Erro ao buscar detalhes:", error);
    return NextResponse.json(
      { error: "Erro ao buscar detalhes" },
      { status: 500 }
    );
  }
}
