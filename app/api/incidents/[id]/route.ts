import { NextResponse } from "next/server";
import { getIncidentById, updateIncident, deleteIncident } from "@/lib/storage";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const incident = await getIncidentById(id);
    
    if (!incident) {
      return NextResponse.json({ error: "Incidente nao encontrado" }, { status: 404 });
    }

    return NextResponse.json(incident);
  } catch (error) {
    console.error("Erro ao buscar incidente:", error);
    return NextResponse.json({ error: "Erro ao buscar incidente" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();
    
    const incident = await getIncidentById(id);
    if (!incident) {
      return NextResponse.json({ error: "Incidente nao encontrado" }, { status: 404 });
    }

    // Extend deadline - recalcula a partir de agora se o tempo expirou
    if (data.action === "extend") {
      const now = Date.now();
      // Se o prazo expirou, recalcula a partir de agora
      const basePrazo = incident.prazoFinal < now ? now : incident.prazoFinal;
      const newPrazoFinal = basePrazo + data.minutosAdicionais * 60000;
      const newPrazoMinutos = incident.prazoMinutos + data.minutosAdicionais;
      
      await updateIncident(id, {
        prazoFinal: newPrazoFinal,
        prazoMinutos: newPrazoMinutos,
      });
      
      return NextResponse.json({
        ...incident,
        prazoFinal: newPrazoFinal,
        prazoMinutos: newPrazoMinutos,
      });
    }

    // Finish incident
    if (data.action === "finish") {
      const finalizadoEm = Date.now();
      await updateIncident(id, {
        status: "finalizado",
        finalizadoEm,
      });
      
      return NextResponse.json({
        ...incident,
        status: "finalizado" as const,
        finalizadoEm,
      });
    }

    // Update print Zabbix
    if (data.action === "updatePrint") {
      await updateIncident(id, {
        printZabbix: data.printZabbix || undefined,
      });
      
      return NextResponse.json({
        ...incident,
        printZabbix: data.printZabbix || undefined,
      });
    }

    return NextResponse.json({ error: "Acao invalida" }, { status: 400 });
  } catch (error) {
    console.error("Erro ao atualizar incidente:", error);
    return NextResponse.json({ error: "Erro ao atualizar incidente" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Sem DELETE_PASSWORD no ambiente, a exclusao fica desativada.
    const esperada = process.env.DELETE_PASSWORD;
    if (!esperada || request.headers.get("x-delete-password") !== esperada) {
      return NextResponse.json({ error: "Senha incorreta" }, { status: 401 });
    }

    const incident = await getIncidentById(id);
    if (!incident) {
      return NextResponse.json({ error: "Incidente nao encontrado" }, { status: 404 });
    }

    await deleteIncident(id);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro ao deletar incidente:", error);
    return NextResponse.json({ error: "Erro ao deletar incidente" }, { status: 500 });
  }
}
