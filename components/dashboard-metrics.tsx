"use client";

import { useMemo, useState, useCallback } from "react";
import { useIncidents } from "@/lib/incident-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateFilter } from "./date-filter";
import { startOfMonth, endOfMonth, format } from "date-fns";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  Activity,
  Loader2,
  Zap,
} from "lucide-react";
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
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts";

const COLORS = ["#22c55e", "#3b82f6", "#ef4444", "#f59e0b", "#8b5cf6"];

export function DashboardMetrics() {
  const { incidents, isLoading } = useIncidents();
  
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    return {
      start: startOfMonth(now).getTime(),
      end: endOfMonth(now).getTime(),
    };
  });

  const handleDateChange = useCallback((start: Date, end: Date) => {
    setDateRange({
      start: start.getTime(),
      end: end.setHours(23, 59, 59, 999),
    });
  }, []);

  const metrics = useMemo(() => {
    const now = Date.now();

    // Filtrar incidentes pelo periodo selecionado
    const filteredIncidents = incidents.filter(
      (inc) => inc.criadoEm >= dateRange.start && inc.criadoEm <= dateRange.end
    );

    const activeIncidents = filteredIncidents.filter((inc) => inc.status === "ativo");
    const finishedIncidents = filteredIncidents.filter((inc) => inc.status === "finalizado");
    const expiredIncidents = activeIncidents.filter((inc) => inc.prazoFinal < now);
    const criticalIncidents = activeIncidents.filter(
      (inc) => (inc.prazoFinal - now) / 60000 <= 5 && inc.prazoFinal > now
    );

    const totalClientes = activeIncidents.reduce((sum, inc) => sum + inc.clientes, 0);
    const totalClientesAll = filteredIncidents.reduce((sum, inc) => sum + inc.clientes, 0);

    // Group by OLT (equipment)
    const byOlt = filteredIncidents.reduce((acc, inc) => {
      const parts = inc.equipamento.split(" ");
      const olt = parts.length > 1 ? parts.slice(0, 2).join(" ") : parts[0] || "Outros";
      acc[olt] = (acc[olt] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by hour
    const byHour = filteredIncidents.reduce((acc, inc) => {
      const hour = new Date(inc.criadoEm).getHours();
      const key = `${hour.toString().padStart(2, "0")}:00`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by day
    const byDay = filteredIncidents.reduce((acc, inc) => {
      const day = format(new Date(inc.criadoEm), "dd/MM");
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total: filteredIncidents.length,
      active: activeIncidents.length,
      finished: finishedIncidents.length,
      expired: expiredIncidents.length,
      critical: criticalIncidents.length,
      totalClientes,
      totalClientesAll,
      byOlt: Object.entries(byOlt)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8),
      byHour: Object.entries(byHour)
        .map(([hour, count]) => ({ hour, count }))
        .sort((a, b) => a.hour.localeCompare(b.hour)),
      byDay: Object.entries(byDay)
        .map(([day, count]) => ({ day, count }))
        .sort((a, b) => {
          const [dayA, monthA] = a.day.split("/").map(Number);
          const [dayB, monthB] = b.day.split("/").map(Number);
          return monthA - monthB || dayA - dayB;
        }),
    };
  }, [incidents, dateRange]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Loader2 className="mb-4 h-12 w-12 text-primary animate-spin" />
        <h3 className="text-lg font-semibold">Carregando metricas...</h3>
      </div>
    );
  }

  const statusData = [
    { name: "Finalizados", value: metrics.finished, color: "#22c55e" },
    { name: "Ativos", value: metrics.active, color: "#3b82f6" },
    { name: "Estourados", value: metrics.expired, color: "#ef4444" },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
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

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border bg-gradient-to-br from-card to-card/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total no Periodo
            </CardTitle>
            <div className="rounded-lg bg-primary/10 p-2">
              <Activity className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-foreground">{metrics.total}</div>
            <p className="mt-1 text-xs text-muted-foreground">rompimentos registrados</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-gradient-to-br from-card to-card/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ativos
            </CardTitle>
            <div className="rounded-lg bg-blue-500/10 p-2">
              <Clock className="h-4 w-4 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-blue-500">{metrics.active}</div>
            <p className="mt-1 text-xs text-muted-foreground">aguardando resolucao</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-gradient-to-br from-card to-card/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Finalizados
            </CardTitle>
            <div className="rounded-lg bg-primary/10 p-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">{metrics.finished}</div>
            <p className="mt-1 text-xs text-muted-foreground">resolvidos com sucesso</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-gradient-to-br from-card to-card/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Clientes Afetados
            </CardTitle>
            <div className="rounded-lg bg-amber-500/10 p-2">
              <Users className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-amber-500">{metrics.totalClientesAll}</div>
            <p className="mt-1 text-xs text-muted-foreground">total no periodo</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {(metrics.expired > 0 || metrics.critical > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {metrics.expired > 0 && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="rounded-full bg-destructive/10 p-3">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <p className="font-semibold text-destructive">Prazo Estourado</p>
                  <p className="text-sm text-muted-foreground">
                    {metrics.expired} incidente(s) com prazo expirado
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
          {metrics.critical > 0 && (
            <Card className="border-warning/50 bg-warning/5">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="rounded-full bg-warning/10 p-3">
                  <Zap className="h-6 w-6 text-warning" />
                </div>
                <div>
                  <p className="font-semibold text-warning">Estado Critico</p>
                  <p className="text-sm text-muted-foreground">
                    {metrics.critical} incidente(s) com menos de 5 minutos
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-sm font-medium">Rompimentos por OLT</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {metrics.byOlt.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={metrics.byOlt} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis type="number" stroke="rgba(255,255,255,0.5)" fontSize={12} tickLine={false} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="rgba(255,255,255,0.5)"
                    fontSize={11}
                    width={100}
                    tickLine={false}
                    tickFormatter={(value) => value.length > 12 ? `${value.slice(0, 12)}...` : value}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1a1a2e",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="value" fill="#22c55e" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                Sem dados para exibir
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-sm font-medium">Status dos Incidentes</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {statusData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1a1a2e",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 flex justify-center gap-6">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2 text-sm">
                      <div
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="font-bold text-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                Sem dados para exibir
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card md:col-span-2">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-sm font-medium">Rompimentos por Dia</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {metrics.byDay.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={metrics.byDay}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="day" stroke="rgba(255,255,255,0.5)" fontSize={12} tickLine={false} />
                  <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1a1a2e",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#22c55e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCount)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[220px] items-center justify-center text-muted-foreground">
                Sem dados para exibir
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
