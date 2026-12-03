import { NextResponse } from "next/server";
import { getIncidentPrint } from "@/lib/storage";

// Carrega o print (base64) de um incidente especifico sob demanda,
// para que a imagem nao trafegue no polling da lista.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const printZabbix = await getIncidentPrint(id);

    if (!printZabbix) {
      return NextResponse.json({ printZabbix: null }, { status: 404 });
    }

    return NextResponse.json({ printZabbix });
  } catch (error) {
    console.error("Erro ao buscar print do incidente:", error);
    return NextResponse.json({ error: "Erro ao buscar print" }, { status: 500 });
  }
}
