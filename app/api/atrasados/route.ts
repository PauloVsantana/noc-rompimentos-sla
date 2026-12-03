import { NextResponse } from "next/server";
import { DEMO, demoAtrasados } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

const ASSUNTO_IDS = [213, 835, 836, 833, 746, 212, 211];

interface OSAtrasadaRow extends RowDataPacket {
  id: number;
  protocolo: string;
  assunto: string;
  id_assunto: number;
  tecnico: string;
  data_agenda: string;
  data_abertura: string;
  status: string;
}

export async function GET() {
  if (DEMO) return NextResponse.json(demoAtrasados());
  try {
    const idsPlaceholder = ASSUNTO_IDS.map(() => "?").join(",");

    // Data de hoje no inicio do dia — O.S. com data_agenda < hoje sao atrasadas
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const year = hoje.getFullYear();
    const month = String(hoje.getMonth() + 1).padStart(2, "0");
    const day = String(hoje.getDate()).padStart(2, "0");
    const hojeStr = `${year}-${month}-${day} 00:00:00`;

    const [rows] = await pool.execute<OSAtrasadaRow[]>(
      `SELECT
        su_oss_chamado.id                                                        AS id,
        su_oss_chamado.protocolo                                                 AS protocolo,
        su_oss_assunto.assunto                                                   AS assunto,
        su_oss_chamado.id_assunto                                                AS id_assunto,
        funcionarios.funcionario                                                 AS tecnico,
        DATE_FORMAT(su_oss_chamado.data_agenda, '%d/%m/%Y %H:%i:%s')            AS data_agenda,
        DATE_FORMAT(su_oss_chamado.data_abertura, '%d/%m/%Y %H:%i:%s')          AS data_abertura,
        su_oss_chamado.status                                                    AS status
      FROM su_oss_chamado
      LEFT JOIN su_oss_assunto ON su_oss_chamado.id_assunto = su_oss_assunto.id
      LEFT JOIN funcionarios   ON su_oss_chamado.id_tecnico = funcionarios.id
      WHERE su_oss_chamado.id_assunto IN (${idsPlaceholder})
        AND su_oss_chamado.status <> 'F'
        AND su_oss_chamado.data_agenda IS NOT NULL
        AND su_oss_chamado.data_agenda < ?
      ORDER BY su_oss_chamado.data_agenda ASC`,
      [...ASSUNTO_IDS, hojeStr]
    );

    return NextResponse.json({ data: rows });
  } catch (err: unknown) {
    const error = err as { code?: string; sqlMessage?: string; message?: string };
    console.error("[atrasados] Erro SQL:", error?.code, error?.sqlMessage ?? error?.message);
    return NextResponse.json({ error: "Erro ao buscar O.S. atrasadas" }, { status: 500 });
  }
}
