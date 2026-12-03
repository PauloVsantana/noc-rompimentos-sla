import { NextRequest, NextResponse } from "next/server";
import { DEMO, buscarPorIdOuProtocolo } from "@/lib/demo";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

interface OSStatusRow extends RowDataPacket {
  id: string;
  status: string;
  id_assunto: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const osIds = searchParams.get("osIds");

  if (!osIds) {
    return NextResponse.json({ results: [] });
  }

  const ids = osIds.split(",").map((id) => id.trim()).filter(Boolean);
  if (ids.length === 0) {
    return NextResponse.json({ results: [] });
  }

  if (DEMO) {
    const results = ids
      .map((id) => buscarPorIdOuProtocolo(id))
      .filter((os) => os && os.idAssunto === "213")
      .map((os) => ({ id: String(os!.id), status: os!.status, id_assunto: os!.idAssunto }));
    return NextResponse.json({ results });
  }

  try {
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await pool.execute<OSStatusRow[]>(
      `SELECT 
        su_oss_chamado.id,
        su_oss_chamado.status,
        su_oss_chamado.id_assunto
      FROM su_oss_chamado
      WHERE su_oss_chamado.id IN (${placeholders})
        AND su_oss_chamado.id_assunto = '213'`,
      ids
    );

    return NextResponse.json({ results: rows });
  } catch (error) {
    console.error("Erro ao verificar status das O.S.:", error);
    return NextResponse.json({ error: "Erro ao consultar banco de dados" }, { status: 500 });
  }
}
