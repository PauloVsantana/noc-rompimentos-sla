"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateFilter } from "./date-filter";
import { startOfMonth, endOfMonth, format } from "date-fns";
import { Clock, CheckCircle2, XCircle, TrendingUp, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { SLADetailModal } from "./sla-detail-modal";

interface SLAData {
  assuntoId: string;
  assuntoNome: string;
  slaHoras: number;
  total: number;
  dentroDoSla: number;
  foraDaSla: number;
  percentualCumprimento: number | null;
  slaMediaHoras: number | null;
  pontuacaoEficiencia: number;
}

type FilterType = "all" | "onTime" | "late";

interface ModalState {
  open: boolean;
  assuntoId: string;
  assuntoNome: string;
  slaHoras: number;
  filter: FilterType;
}

export function SLACards() {
  const [slaData, setSlaData] = useState<SLAData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    return {
      start: startOfMonth(now),
      end: endOfMonth(now),
    };
  });
  const [modalState, setModalState] = useState<ModalState>({
    open: false,
    assuntoId: "",
    assuntoNome: "",
    slaHoras: 0,
    filter: "all",
  });

  const fetchSLAData = useCallback(async () => {
    setIsLoading(true);
    try {
      const startDate = format(dateRange.start, "yyyy-MM-dd");
      const endDate = format(dateRange.end, "yyyy-MM-dd");
      
      const response = await fetch(
        `/api/sla?startDate=${startDate}&endDate=${endDate}`
      );
      
      if (!response.ok) {
        throw new Error("Erro ao buscar dados de SLA");
      }
      
      const data = await response.json();
      setSlaData(data);
    } catch (error) {
      console.error("Erro ao carregar dados de SLA:", error);
    } finally {
      setIsLoading(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchSLAData();
  }, [fetchSLAData]);

  const handleDateChange = useCallback((start: Date, end: Date) => {
    setDateRange({
      start,
      end: new Date(end.setHours(23, 59, 59, 999)),
    });
  }, []);

  const openModal = (item: SLAData, filter: FilterType = "all") => {
    setModalState({
      open: true,
      assuntoId: item.assuntoId,
      assuntoNome: item.assuntoNome,
      slaHoras: item.slaHoras,
      filter,
    });
  };

  const getColorByPercentage = (percentage: number) => {
    if (percentage >= 90) return "text-green-500";
    if (percentage >= 75) return "text-yellow-500";
    if (percentage >= 60) return "text-orange-500";
    return "text-red-500";
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return "bg-green-500";
    if (percentage >= 75) return "bg-yellow-500";
    if (percentage >= 60) return "bg-orange-500";
    return "bg-red-500";
  };

  const getPontuacaoColor = (pontuacao: number) => {
    if (pontuacao === 10) return "bg-green-500 text-white";
    if (pontuacao === 5) return "bg-yellow-500 text-black";
    return "bg-red-500 text-white";
  };

  const getPontuacaoLabel = (pontuacao: number) => {
    return `${pontuacao} pts`;
  };

  const formatarHorasMinutos = (horas: number) => {
    const h = Math.floor(horas);
    const m = Math.round((horas - h) * 60);
    return `${h}:${m.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card className="border-border bg-card/50">
          <CardContent className="py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Filtrar por período:
              </span>
              <DateFilter onDateChange={handleDateChange} />
            </div>
          </CardContent>
        </Card>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="mb-4 h-12 w-12 animate-spin text-primary" />
          <h3 className="text-lg font-semibold">Carregando dados de SLA...</h3>
        </div>
      </div>
    );
  }

  const totalGeral = slaData.reduce((sum, item) => sum + item.total, 0);
  const dentroDoSlaGeral = slaData.reduce((sum, item) => sum + item.dentroDoSla, 0);
  const percentualGeralCumprimento = totalGeral > 0 
    ? (dentroDoSlaGeral / totalGeral) * 100 
    : 0;
  
  // Calcular SLA médio geral ponderado
  const totalHorasPonderado = slaData.reduce(
    (sum, item) => sum + ((item.slaMediaHoras || 0) * item.total),
    0
  );
  const slaMediaGeralHoras = totalGeral > 0 ? totalHorasPonderado / totalGeral : 0;
  
  // Calcular pontuação de eficiência geral baseada no tempo médio geral
  let pontuacaoGeralEficiencia = 0;
  if (slaMediaGeralHoras <= 6) {
    pontuacaoGeralEficiencia = 10;
  } else if (slaMediaGeralHoras <= 8) {
    pontuacaoGeralEficiencia = 5;
  } else {
    pontuacaoGeralEficiencia = 0;
  }

  return (
    <div className="space-y-6">
      {/* Filtro de Data */}
      <Card className="border-border bg-card/50">
        <CardContent className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Filtrar por período:
            </span>
            <DateFilter onDateChange={handleDateChange} />
          </div>
        </CardContent>
      </Card>

      {/* Card de Resumo Geral */}
      <Card className="border-border bg-gradient-to-br from-primary/10 to-primary/5">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-primary" />
            Resumo Geral de SLA
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Total de Chamados
              </p>
              <p className="text-3xl font-bold text-foreground">{totalGeral}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Dentro do SLA
              </p>
              <p className="text-3xl font-bold text-green-500">{dentroDoSlaGeral}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Taxa de Cumprimento
              </p>
              <div className="flex items-baseline gap-2">
                <span className="rounded border border-muted-foreground/30 bg-muted/50 px-2 py-0.5 text-lg font-semibold text-muted-foreground">
                  {formatarHorasMinutos(slaMediaGeralHoras)}
                </span>
                <p className={`text-3xl font-bold ${getColorByPercentage(percentualGeralCumprimento)}`}>
                  {percentualGeralCumprimento.toFixed(1)}%
                </p>
                {totalGeral > 0 && (
                  <span className={`rounded px-2 py-0.5 text-sm font-bold ${getPontuacaoColor(pontuacaoGeralEficiencia)}`}>
                    {getPontuacaoLabel(pontuacaoGeralEficiencia)}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="mt-4">
            <Progress 
              value={percentualGeralCumprimento} 
              className="h-3"
            />
          </div>
        </CardContent>
      </Card>

      {/* Cards de SLA por Assunto */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {slaData.map((item) => (
          <Card
            key={item.assuntoId}
            className="border-border bg-gradient-to-br from-card to-card/80 transition-all hover:shadow-lg"
          >
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center justify-between text-base">
                <span className="truncate">{item.assuntoNome}</span>
                <div className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1">
                  <Clock className="h-3 w-3 text-primary" />
                  <span className="text-xs font-semibold text-primary">
                    {item.slaHoras}h
                  </span>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-4">
                {/* Percentual de Cumprimento */}
                <div className="text-center">
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="rounded border border-muted-foreground/30 bg-muted/50 px-2 py-0.5 text-lg font-semibold text-muted-foreground">
                      {formatarHorasMinutos(item.slaMediaHoras ?? 0)}
                    </span>
                    <p
                      className={`text-4xl font-bold ${getColorByPercentage(
                        item.percentualCumprimento ?? 0
                      )}`}
                    >
                      {(item.percentualCumprimento ?? 0).toFixed(1)}%
                    </p>
                    {item.total > 0 && (
                      <span className={`rounded px-2 py-0.5 text-sm font-bold ${getPontuacaoColor(item.pontuacaoEficiencia)}`}>
                        {getPontuacaoLabel(item.pontuacaoEficiencia)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Taxa de cumprimento
                  </p>
                </div>

                {/* Barra de Progresso */}
                <div className="space-y-2">
                  <Progress
                    value={item.percentualCumprimento ?? 0}
                    className="h-2"
                  />
                </div>

                {/* Estatísticas - Clicáveis */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <button
                    onClick={() => openModal(item, "all")}
                    className="rounded-lg bg-muted/50 p-2 transition-all hover:bg-muted hover:ring-2 hover:ring-primary/50 cursor-pointer"
                  >
                    <p className="text-lg font-bold text-foreground">
                      {item.total}
                    </p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </button>
                  <button
                    onClick={() => openModal(item, "onTime")}
                    className="rounded-lg bg-green-500/10 p-2 transition-all hover:bg-green-500/20 hover:ring-2 hover:ring-green-500/50 cursor-pointer"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      <p className="text-lg font-bold text-green-500">
                        {item.dentroDoSla}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">No prazo</p>
                  </button>
                  <button
                    onClick={() => openModal(item, "late")}
                    className="rounded-lg bg-red-500/10 p-2 transition-all hover:bg-red-500/20 hover:ring-2 hover:ring-red-500/50 cursor-pointer"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <XCircle className="h-3 w-3 text-red-500" />
                      <p className="text-lg font-bold text-red-500">
                        {item.foraDaSla}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">Atrasados</p>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {slaData.length === 0 && (
        <Card className="border-border bg-card/50">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Clock className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Nenhum dado encontrado</h3>
            <p className="text-sm text-muted-foreground">
              Não há chamados finalizados no período selecionado.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Modal de Detalhes */}
      <SLADetailModal
        open={modalState.open}
        onOpenChange={(open) => setModalState((prev) => ({ ...prev, open }))}
        assuntoId={modalState.assuntoId}
        assuntoNome={modalState.assuntoNome}
        slaHoras={modalState.slaHoras}
        startDate={format(dateRange.start, "yyyy-MM-dd")}
        endDate={format(dateRange.end, "yyyy-MM-dd")}
        initialFilter={modalState.filter}
      />
    </div>
  );
}
