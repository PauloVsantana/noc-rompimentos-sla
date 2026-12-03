"use client";

import { useState, useCallback } from "react";
import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Trophy, Tag, AlertCircle, Users, X } from "lucide-react";
import { DateFilter } from "./date-filter";
import { format, startOfMonth, endOfMonth } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface RankingData {
  rankingTecnicos: { nome: string; total: number }[];
  rankingAssuntos: { assunto: string; total: number }[];
  rankingOperadores: { nome: string; id: string; total: number }[];
}

interface OSDetail {
  id: number;
  tecnico: string;
  assunto: string;
}

interface DetailsData {
  items: OSDetail[];
}

interface ModalState {
  isOpen: boolean;
  type: "tecnico" | "assunto" | "operador" | null;
  filterValue: string;
  title: string;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

const COLORS = [
  "#22c55e",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

export function RankingCharts() {
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    return {
      startDate: format(startOfMonth(now), "yyyy-MM-dd"),
      endDate: format(endOfMonth(now), "yyyy-MM-dd 23:59:59"),
    };
  });

  const [modal, setModal] = useState<ModalState>({
    isOpen: false,
    type: null,
    filterValue: "",
    title: "",
  });

  const handleDateChange = useCallback((start: Date, end: Date) => {
    setDateRange({
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd 23:59:59"),
    });
  }, []);

  const { data, error, isLoading } = useSWR<RankingData>(
    `/api/ranking?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}`,
    fetcher,
    { refreshInterval: 60000 }
  );

  // Buscar detalhes quando o modal estiver aberto
  const { data: detailsData, isLoading: detailsLoading } = useSWR<DetailsData>(
    modal.isOpen && modal.type && modal.filterValue
      ? `/api/ranking/details?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}&type=${modal.type}&filter=${encodeURIComponent(modal.filterValue)}`
      : null,
    fetcher
  );

  const openModal = (
    type: "tecnico" | "assunto" | "operador",
    filterValue: string,
    title: string
  ) => {
    setModal({
      isOpen: true,
      type,
      filterValue,
      title,
    });
  };

  const closeModal = () => {
    setModal({
      isOpen: false,
      type: null,
      filterValue: "",
      title: "",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/50">
        <CardContent className="flex items-center justify-center gap-2 py-8 text-destructive">
          <AlertCircle className="h-5 w-5" />
          <span>Erro ao carregar rankings do banco de dados</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Modal de Detalhes */}
      <Dialog open={modal.isOpen} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{modal.title}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            {detailsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Spinner className="h-6 w-6" />
              </div>
            ) : detailsData?.items && detailsData.items.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">ID da O.S.</TableHead>
                    <TableHead>Tecnico</TableHead>
                    <TableHead>Assunto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailsData.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono font-medium">
                        {item.id}
                      </TableCell>
                      <TableCell>{item.tecnico}</TableCell>
                      <TableCell>{item.assunto}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                Nenhuma O.S. encontrada
              </div>
            )}
          </div>
          {detailsData?.items && (
            <div className="pt-2 text-sm text-muted-foreground border-t">
              Total: {detailsData.items.length} O.S.
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Filtro de Data */}
      <Card className="border-border bg-card/50">
        <CardContent className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Filtrar por periodo:
            </span>
            <DateFilter onDateChange={handleDateChange} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ranking de Tecnicos */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-5 w-5 text-warning" />
              Ranking de Tecnicos - Infra Rompimentos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data?.rankingTecnicos && data.rankingTecnicos.length > 0 ? (
              <div className="space-y-4">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={data.rankingTecnicos}
                    layout="vertical"
                    margin={{ left: 10, right: 30 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.1)"
                    />
                    <XAxis
                      type="number"
                      stroke="rgba(255,255,255,0.5)"
                      fontSize={12}
                      tickLine={false}
                    />
                    <YAxis
                      dataKey="nome"
                      type="category"
                      stroke="rgba(255,255,255,0.5)"
                      fontSize={11}
                      width={120}
                      tickFormatter={(value) =>
                        value.length > 15 ? `${value.slice(0, 15)}...` : value
                      }
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1a1a2e",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                      formatter={(value: number) => [
                        `${value} chamados`,
                        "Total",
                      ]}
                    />
                    <Bar
                      dataKey="total"
                      fill="#22c55e"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>

                {/* Lista de ranking */}
                <div className="space-y-2">
                  {data.rankingTecnicos.slice(0, 5).map((tecnico, idx) => (
                    <div
                      key={tecnico.nome}
                      className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 transition-colors hover:bg-secondary/70"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                            idx === 0
                              ? "bg-yellow-500 text-yellow-950"
                              : idx === 1
                                ? "bg-gray-400 text-gray-900"
                                : idx === 2
                                  ? "bg-amber-600 text-amber-950"
                                  : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-medium text-foreground">{tecnico.nome}</span>
                      </div>
                      <button
                        onClick={() =>
                          openModal(
                            "tecnico",
                            tecnico.nome,
                            `O.S. Finalizadas - ${tecnico.nome}`
                          )
                        }
                        className="font-mono text-lg font-bold text-primary hover:text-primary/80 hover:underline cursor-pointer transition-colors"
                      >
                        {tecnico.total}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                Sem dados de tecnicos para o periodo selecionado
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ranking de Assuntos */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-base">
              <Tag className="h-5 w-5 text-chart-2" />
              Ranking de Assuntos - Infra Rompimentos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data?.rankingAssuntos && data.rankingAssuntos.length > 0 ? (
              <div className="space-y-4">
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={data.rankingAssuntos.slice(0, 6)}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={3}
                      dataKey="total"
                      nameKey="assunto"
                      label={({ assunto, percent }) =>
                        `${assunto.slice(0, 12)}${assunto.length > 12 ? "..." : ""} (${(percent * 100).toFixed(0)}%)`
                      }
                      labelLine={{ stroke: "rgba(255,255,255,0.3)" }}
                    >
                      {data.rankingAssuntos.slice(0, 6).map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1a1a2e",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                      formatter={(value: number, name: string) => [
                        `${value} chamados`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Lista de assuntos */}
                <div className="space-y-2">
                  {data.rankingAssuntos.slice(0, 5).map((item, idx) => (
                    <div
                      key={item.assunto}
                      className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 transition-colors hover:bg-secondary/70"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-4 w-4 rounded-full"
                          style={{
                            backgroundColor: COLORS[idx % COLORS.length],
                          }}
                        />
                        <span
                          className="font-medium text-foreground"
                          title={item.assunto}
                        >
                          {item.assunto.length > 35
                            ? `${item.assunto.slice(0, 35)}...`
                            : item.assunto}
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          openModal(
                            "assunto",
                            item.assunto,
                            `O.S. - ${item.assunto}`
                          )
                        }
                        className="font-mono text-lg font-bold text-primary hover:text-primary/80 hover:underline cursor-pointer transition-colors"
                      >
                        {item.total}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                Sem dados de assuntos para o periodo selecionado
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ranking de O.S. Abertas por Operador */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5 text-green-500" />
              O.S. Abertas por Operador
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data?.rankingOperadores && data.rankingOperadores.length > 0 ? (
              <div className="space-y-2">
                {data.rankingOperadores.slice(0, 10).map((operador, idx) => (
                  <div
                    key={operador.id}
                    className="flex items-center justify-between rounded-lg bg-secondary/50 px-4 py-3 transition-colors hover:bg-secondary/70"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                          idx === 0
                            ? "bg-yellow-500 text-yellow-950"
                            : idx === 1
                              ? "bg-gray-400 text-gray-900"
                              : idx === 2
                                ? "bg-amber-600 text-amber-950"
                                : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{operador.nome}</span>
                        <span className="text-xs text-muted-foreground">ID: {operador.id}</span>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        openModal(
                          "operador",
                          operador.id,
                          `O.S. Abertas - ${operador.nome}`
                        )
                      }
                      className="font-mono text-lg font-bold text-emerald-500 hover:text-emerald-400 hover:underline cursor-pointer transition-colors"
                    >
                      {operador.total}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                Sem dados de operadores para o periodo selecionado
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
