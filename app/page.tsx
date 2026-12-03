"use client";

import { useState } from "react";
import { IncidentProvider } from "@/lib/incident-context";
import { Header } from "@/components/header";
import { IncidentForm } from "@/components/incident-form";
import { IncidentList } from "@/components/incident-list";
import { DashboardMetrics } from "@/components/dashboard-metrics";
import { RankingCharts } from "@/components/ranking-charts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, Plus, List, Trophy, Clock, Cable, Target } from "lucide-react";
import { AtrasadosList } from "@/components/atrasados-list";
import { CtoRompimentoTab } from "@/components/cto-rompimento-tab";
import { SLACards } from "@/components/sla-cards";

function DashboardContent() {
  const [activeTab, setActiveTab] = useState("incidentes");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-4xl grid-cols-7 bg-secondary/50 p-1">
            <TabsTrigger 
              value="incidentes" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Incidentes</span>
            </TabsTrigger>
            <TabsTrigger 
              value="novo" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Novo</span>
            </TabsTrigger>
            <TabsTrigger 
              value="metricas" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Metricas</span>
            </TabsTrigger>
            <TabsTrigger 
              value="sla" 
              className="flex items-center gap-2 data-[state=active]:bg-blue-500/80 data-[state=active]:text-white"
            >
              <Target className="h-4 w-4" />
              <span className="hidden sm:inline">SLA</span>
            </TabsTrigger>
            <TabsTrigger 
              value="ranking" 
              className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Ranking</span>
            </TabsTrigger>
            <TabsTrigger 
              value="atrasados" 
              className="flex items-center gap-2 data-[state=active]:bg-amber-500/80 data-[state=active]:text-white"
            >
              <Clock className="h-4 w-4" />
              <span className="hidden sm:inline">Atrasados</span>
            </TabsTrigger>
            <TabsTrigger 
              value="cto" 
              className="flex items-center gap-2 data-[state=active]:bg-orange-500/80 data-[state=active]:text-white"
            >
              <Cable className="h-4 w-4" />
              <span className="hidden sm:inline">Rompimento CTO</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="incidentes" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">Incidentes Ativos</h2>
                <p className="text-sm text-muted-foreground">
                  Monitoramento em tempo real dos rompimentos de rede
                </p>
              </div>
            </div>
            <IncidentList />
          </TabsContent>

          <TabsContent value="novo" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">Registrar Incidente</h2>
                <p className="text-sm text-muted-foreground">
                  Preencha os dados do novo rompimento de fibra
                </p>
              </div>
            </div>
            <IncidentForm />
          </TabsContent>

          <TabsContent value="metricas" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">Metricas e Analises</h2>
                <p className="text-sm text-muted-foreground">
                  Indicadores operacionais de rompimentos por periodo
                </p>
              </div>
            </div>
            <DashboardMetrics />
          </TabsContent>

          <TabsContent value="sla" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">SLA por Assunto</h2>
                <p className="text-sm text-muted-foreground">
                  Indicadores de cumprimento de SLA por assunto de infraestrutura
                </p>
              </div>
            </div>
            <SLACards />
          </TabsContent>

          <TabsContent value="ranking" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">Rankings de Infra</h2>
                <p className="text-sm text-muted-foreground">
                  Ranking de tecnicos e assuntos de infraestrutura por periodo
                </p>
              </div>
            </div>
            <RankingCharts />
          </TabsContent>

          <TabsContent value="atrasados" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-foreground">O.S. Atrasadas</h2>
                <p className="text-sm text-muted-foreground">
                  O.S. de infra em aberto com agendamento anterior ao dia de hoje
                </p>
              </div>
            </div>
            <AtrasadosList />
          </TabsContent>

          <TabsContent value="cto" className="space-y-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Rompimento CTO</h2>
              <p className="text-sm text-muted-foreground">
                Registre e acompanhe rompimentos de CTO — o card de confirmacao aparece automaticamente quando a O.S. for finalizada
              </p>
            </div>
            <CtoRompimentoTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function Page() {
  return (
    <IncidentProvider>
      <DashboardContent />
    </IncidentProvider>
  );
}
