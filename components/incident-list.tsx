"use client";

import { useIncidents } from "@/lib/incident-context";
import { IncidentCard } from "./incident-card";
import { DateFilter } from "./date-filter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { startOfMonth, endOfMonth, isWithinInterval } from "date-fns";

export function IncidentList() {
  const { incidents, isLoading, error, refreshIncidents } = useIncidents();
  
  // Filtro de data - mes atual por padrao
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  });

  // Filtra incidentes pelo periodo selecionado
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const incidentDate = new Date(inc.criadoEm);
      return isWithinInterval(incidentDate, { start: dateRange.start, end: dateRange.end });
    });
  }, [incidents, dateRange]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/20">
        <div className="p-4 rounded-full bg-red-500/10 mb-4">
          <AlertCircle className="h-10 w-10 text-red-400" />
        </div>
        <h3 className="text-lg font-semibold text-red-400">Erro ao carregar incidentes</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Nao foi possivel conectar ao servidor.
        </p>
        <Button onClick={refreshIncidents} variant="outline" className="border-red-500/30 hover:bg-red-500/10">
          <RefreshCw className="mr-2 h-4 w-4" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="relative">
          <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-xl animate-pulse" />
          <Loader2 className="relative h-12 w-12 text-emerald-400 animate-spin" />
        </div>
        <h3 className="text-lg font-semibold mt-4">Carregando incidentes...</h3>
        <p className="text-sm text-muted-foreground">
          Buscando dados do servidor
        </p>
      </div>
    );
  }

  const activeIncidents = filteredIncidents.filter((inc) => inc.status === "ativo");
  const finishedIncidents = filteredIncidents.filter((inc) => inc.status === "finalizado");

  // Sort by urgency (less time remaining first)
  const sortedActive = [...activeIncidents].sort((a, b) => {
    const aRemaining = a.prazoFinal - Date.now();
    const bRemaining = b.prazoFinal - Date.now();
    return aRemaining - bRemaining;
  });

  // Sort finished by most recent
  const sortedFinished = [...finishedIncidents].sort(
    (a, b) => (b.finalizadoEm || 0) - (a.finalizadoEm || 0)
  );

  return (
    <div className="space-y-4">
      <DateFilter value={dateRange} onChange={setDateRange} />
      
      <Tabs defaultValue="ativos" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-slate-800/50 border border-slate-700/50 p-1 rounded-xl">
          <TabsTrigger 
            value="ativos" 
            className="flex items-center gap-2 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-500/20 data-[state=active]:to-orange-500/20 data-[state=active]:border data-[state=active]:border-amber-500/30"
          >
            <Zap className="h-4 w-4" />
            Ativos ({activeIncidents.length})
          </TabsTrigger>
          <TabsTrigger 
            value="finalizados" 
            className="flex items-center gap-2 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500/20 data-[state=active]:to-green-500/20 data-[state=active]:border data-[state=active]:border-emerald-500/30"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finalizados ({finishedIncidents.length})
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="ativos" className="mt-4 space-y-4">
          {sortedActive.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl bg-gradient-to-br from-emerald-500/10 to-green-500/5 border border-emerald-500/20">
              <div className="p-4 rounded-full bg-emerald-500/10 mb-4">
                <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-emerald-400">Nenhum incidente ativo</h3>
              <p className="text-sm text-muted-foreground">
                Todos os incidentes foram resolvidos!
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {sortedActive.map((incident) => (
                <IncidentCard key={incident.id} incident={incident} />
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="finalizados" className="mt-4 space-y-4">
          {sortedFinished.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center rounded-xl bg-gradient-to-br from-slate-500/10 to-slate-600/5 border border-slate-500/20">
              <div className="p-4 rounded-full bg-slate-500/10 mb-4">
                <AlertCircle className="h-10 w-10 text-slate-400" />
              </div>
              <h3 className="text-lg font-semibold">Nenhum incidente finalizado</h3>
              <p className="text-sm text-muted-foreground">
                Os incidentes finalizados aparecerao aqui.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {sortedFinished.map((incident) => (
                <IncidentCard key={incident.id} incident={incident} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
