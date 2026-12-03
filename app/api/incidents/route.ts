import { NextResponse } from "next/server";
import { getAllIncidentsLight, createIncident, type StoredIncident } from "@/lib/storage";

export async function GET() {
  try {
    // Retorna a lista SEM as imagens base64 (campo hasPrint indica se ha print).
    // O print e carregado sob demanda via /api/incidents/[id]/print.
    const incidents = await getAllIncidentsLight();
    return NextResponse.json(incidents);
  } catch (error) {
    console.error("Erro ao buscar incidentes:", error);
    return NextResponse.json({ error: "Erro ao buscar incidentes" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const now = Date.now();
    const id = crypto.randomUUID();
    
    const incident: StoredIncident = {
      id,
      equipamento: data.equipamento,
      clientes: data.clientes,
      protocolo: data.protocolo,
      localizacao: data.localizacao,
      linkMaps: data.linkMaps || "",
      linkSmartolt: data.linkSmartolt || "",
      linkInstatus: data.linkInstatus || "",
      prazoMinutos: data.prazoMinutos,
      criadoEm: now,
      prazoFinal: now + data.prazoMinutos * 60000,
      status: "ativo",
    };

    await createIncident(incident);

    return NextResponse.json(incident);
  } catch (error) {
    console.error("Erro ao criar incidente:", error);
    return NextResponse.json({ error: "Erro ao criar incidente" }, { status: 500 });
  }
}
