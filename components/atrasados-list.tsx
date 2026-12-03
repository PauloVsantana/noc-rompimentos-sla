"use client";

import useSWR from "swr";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Calendar,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  User,
  Wrench,
} from "lucide-react";
import { ChamadoModal } from "./chamado-modal";

interface OSAtrasada {
  id: number;
  protocolo: string;
  assunto: string;
  id_assunto: number;
  tecnico: string;
  data_agenda: string;
  data_abertura: string;
  status: string;
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function diasAtraso(dataAgendaStr: string): number {
  // dataAgendaStr formato: "dd/mm/yyyy hh:mm:ss"
  const [datePart] = dataAgendaStr.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  const dataAgenda = new Date(year, month - 1, day);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const diff = hoje.getTime() - dataAgenda.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function getAssuntoColor(idAssunto: number) {
  const map: Record<number, string> = {
    213: "bg-red-500/20 text-red-400 border-red-500/30",
    835: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    836: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    833: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    746: "bg-rose-500/20 text-rose-400 border-rose-500/30",
    212: "bg-pink-500/20 text-pink-400 border-pink-500/30",
    211: "bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30",
  };
  return map[idAssunto] ?? "bg-slate-500/20 text-slate-400 border-slate-500/30";
}

function getAtrasoColor(dias: number) {
  if (dias >= 7) return "bg-red-500/20 text-red-400 border-red-500/40";
  if (dias >= 3) return "bg-orange-500/20 text-orange-400 border-orange-500/40";
  return "bg-amber-500/20 text-amber-400 border-amber-500/40";
}

function OSCard({ os }: { os: OSAtrasada }) {
  const atraso = diasAtraso(os.data_agenda);

  return (
    <Card className="border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-orange-500/5 transition-all hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10">
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant="outline"
              className={`text-xs font-semibold ${getAssuntoColor(os.id_assunto)}`}
            >
              {os.assunto}
            </Badge>
            <Badge
              variant="outline"
              className={`text-xs font-semibold ${getAtrasoColor(atraso)}`}
            >
              <AlertTriangle className="h-3 w-3 mr-1" />
              {atraso === 1 ? "1 dia atrasado" : `${atraso} dias atrasados`}
            </Badge>
          </div>
          <ChamadoModal protocolo={String(os.id)}>
            <button className="flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap">
              <FileText className="h-3.5 w-3.5" />
              #{os.id}
            </button>
          </ChamadoModal>
        </div>

        {/* Dados */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* Tecnico */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <div className="p-1.5 rounded-md bg-cyan-500/10">
              <User className="h-3.5 w-3.5 text-cyan-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">Tecnico</p>
              <p className="text-xs font-medium text-white truncate">{os.tecnico || "Nao atribuido"}</p>
            </div>
          </div>

          {/* Data agenda */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <div className="p-1.5 rounded-md bg-amber-500/10">
              <Calendar className="h-3.5 w-3.5 text-amber-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">Agendado para</p>
              <p className="text-xs font-medium text-amber-300 truncate">{os.data_agenda}</p>
            </div>
          </div>

          {/* Data abertura */}
          <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-800/50 border border-slate-700/40">
            <div className="p-1.5 rounded-md bg-slate-500/10">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">Abertura</p>
              <p className="text-xs font-medium text-white truncate">{os.data_abertura}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AtrasadosList() {
  const { data, error, isLoading, mutate } = useSWR<{ data: OSAtrasada[] }>(
    "/api/atrasados",
    fetcher,
    { refreshInterval: 60000 }
  );

  const hoje = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Loader2 className="h-10 w-10 text-amber-400 animate-spin mb-4" />
        <p className="text-sm text-muted-foreground">Buscando O.S. atrasadas...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl bg-red-500/5 border border-red-500/20">
        <AlertTriangle className="h-10 w-10 text-red-400 mb-3" />
        <h3 className="text-base font-semibold text-red-400">Erro ao carregar</h3>
        <p className="text-xs text-muted-foreground mb-4">Nao foi possivel buscar as O.S. atrasadas.</p>
        <Button onClick={() => mutate()} variant="outline" size="sm" className="border-red-500/30 hover:bg-red-500/10">
          <RefreshCw className="mr-2 h-3.5 w-3.5" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  const lista = data?.data ?? [];

  return (
    <div className="space-y-4">
      {/* Cabecalho com contagem e data */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <Wrench className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">
              O.S. abertas com agendamento anterior a <span className="text-amber-400 font-semibold">{hoje}</span>
            </p>
            <p className="text-xs text-muted-foreground">Assuntos: Infra Rompimentos</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-sm font-bold px-3 py-1">
            {lista.length} O.S.
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => mutate()}
            className="border-slate-600 hover:bg-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-xl bg-emerald-500/5 border border-emerald-500/20">
          <div className="p-4 rounded-full bg-emerald-500/10 mb-4">
            <AlertTriangle className="h-10 w-10 text-emerald-400" />
          </div>
          <h3 className="text-lg font-semibold text-emerald-400">Nenhuma O.S. atrasada</h3>
          <p className="text-sm text-muted-foreground">
            Todas as O.S. de infra estao dentro do prazo.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((os) => (
            <OSCard key={os.id} os={os} />
          ))}
        </div>
      )}
    </div>
  );
}
