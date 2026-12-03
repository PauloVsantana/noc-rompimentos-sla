"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  User,
  Calendar,
  Hash,
} from "lucide-react";

interface ChamadoDetail {
  id: number;
  dataAbertura: string;
  dataFechamento: string;
  assunto: string;
  tecnico: string;
  tempoDecorridoHoras: number;
  dentroDoSla: boolean;
  horasEstouradas: number;
  slaHoras: number;
}

interface SLADetailData {
  assuntoId: string;
  slaHoras: number;
  chamados: ChamadoDetail[];
  total: number;
}

type FilterType = "all" | "onTime" | "late";

interface SLADetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assuntoId: string;
  assuntoNome: string;
  slaHoras: number;
  startDate: string;
  endDate: string;
  initialFilter?: FilterType;
}

export function SLADetailModal({
  open,
  onOpenChange,
  assuntoId,
  assuntoNome,
  slaHoras,
  startDate,
  endDate,
  initialFilter = "all",
}: SLADetailModalProps) {
  const [data, setData] = useState<SLADetailData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState<FilterType>(initialFilter);

  useEffect(() => {
    if (open) {
      setFilter(initialFilter);
      fetchDetails(initialFilter);
    }
  }, [open, assuntoId, startDate, endDate, initialFilter]);

  const fetchDetails = async (filterType: FilterType) => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/sla/details?assuntoId=${assuntoId}&startDate=${startDate}&endDate=${endDate}&filter=${filterType}`
      );
      if (!response.ok) {
        throw new Error("Erro ao buscar detalhes");
      }
      const result = await response.json();
      setData(result);
    } catch (error) {
      console.error("Erro ao carregar detalhes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (newFilter: FilterType) => {
    setFilter(newFilter);
    fetchDetails(newFilter);
  };

  const formatHorasEstouradas = (horas: number) => {
    if (horas <= 0) return null;
    
    const horasInteiras = Math.floor(horas);
    const minutos = Math.round((horas - horasInteiras) * 60);
    
    if (horasInteiras === 0) {
      return `${minutos}min`;
    }
    if (minutos === 0) {
      return `${horasInteiras}h`;
    }
    return `${horasInteiras}h ${minutos}min`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-fit max-w-[95vw] max-h-[90vh] border-2 border-primary/20 bg-background">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Detalhes de SLA - {assuntoNome}
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            <Badge variant="outline" className="bg-primary/10">
              <Clock className="mr-1 h-3 w-3" />
              SLA: {slaHoras}h
            </Badge>
            <span className="text-muted-foreground">
              Período: {startDate} a {endDate}
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Filtros */}
        <div className="flex gap-2 border-b border-border pb-3">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterChange("all")}
          >
            Todos
          </Button>
          <Button
            variant={filter === "onTime" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterChange("onTime")}
            className={filter === "onTime" ? "bg-green-600 hover:bg-green-700" : ""}
          >
            <CheckCircle2 className="mr-1 h-4 w-4" />
            No Prazo
          </Button>
          <Button
            variant={filter === "late" ? "default" : "outline"}
            size="sm"
            onClick={() => handleFilterChange("late")}
            className={filter === "late" ? "bg-red-600 hover:bg-red-700" : ""}
          >
            <XCircle className="mr-1 h-4 w-4" />
            Atrasados
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner className="h-8 w-8" />
          </div>
        ) : data && data.chamados.length > 0 ? (
          <ScrollArea className="h-[500px]">
            <Table className="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[80px]">
                    <div className="flex items-center gap-1">
                      <Hash className="h-3 w-3" />
                      ID
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Abertura
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Fechamento
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      Técnico
                    </div>
                  </TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Estouro
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.chamados.map((chamado) => (
                  <TableRow key={chamado.id}>
                    <TableCell className="font-mono font-medium">
                      {chamado.id}
                    </TableCell>
                    <TableCell className="text-sm">
                      {chamado.dataAbertura}
                    </TableCell>
                    <TableCell className="text-sm">
                      {chamado.dataFechamento}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-normal">
                        {chamado.tecnico}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {chamado.dentroDoSla ? (
                        <Badge className="bg-green-500/20 text-green-500 hover:bg-green-500/30">
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          No Prazo
                        </Badge>
                      ) : (
                        <Badge className="bg-red-500/20 text-red-500 hover:bg-red-500/30">
                          <XCircle className="mr-1 h-3 w-3" />
                          Atrasado
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {chamado.horasEstouradas > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-1 text-sm font-semibold text-red-500">
                          <AlertTriangle className="h-3 w-3" />
                          +{formatHorasEstouradas(chamado.horasEstouradas)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Clock className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-semibold">Nenhum chamado encontrado</h3>
            <p className="text-sm text-muted-foreground">
              Não há chamados {filter === "onTime" ? "no prazo" : filter === "late" ? "atrasados" : ""} no período selecionado.
            </p>
          </div>
        )}

        {data && data.chamados.length > 0 && (
          <div className="flex items-center justify-between border-t-2 border-primary/20 pt-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Total: <strong className="text-lg text-foreground">{data.total}</strong> chamados
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground">Taxa:</span>
                <span className={`text-2xl font-bold ${
                  data.chamados.length > 0 
                    ? data.chamados.filter(c => c.dentroDoSla).length / data.chamados.length >= 0.9
                      ? 'text-green-500'
                      : data.chamados.filter(c => c.dentroDoSla).length / data.chamados.length >= 0.75
                      ? 'text-yellow-500'
                      : data.chamados.filter(c => c.dentroDoSla).length / data.chamados.length >= 0.6
                      ? 'text-orange-500'
                      : 'text-red-500'
                    : 'text-muted-foreground'
                }`}>
                  {data.chamados.length > 0 
                    ? ((data.chamados.filter(c => c.dentroDoSla).length / data.chamados.length) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
