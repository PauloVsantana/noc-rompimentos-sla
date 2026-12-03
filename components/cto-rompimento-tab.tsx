"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Cable, CheckCircle, X, AlertTriangle, Clock, User, Box, FileText, RefreshCw } from "lucide-react";
import {
  CtoRompimentoModal,
  type CtoRompimento,
  getRompimentosFromStorage,
  saveRompimentosToStorage,
} from "@/components/cto-rompimento-modal";

interface OSStatusResult {
  id: string;
  status: string;
  id_assunto: string;
}

export function CtoRompimentoTab() {
  const [rompimentos, setRompimentos] = useState<CtoRompimento[]>([]);
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const loadFromStorage = useCallback(() => {
    setRompimentos(getRompimentosFromStorage());
  }, []);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Verifica no banco se as O.S. ativas (assunto 213) foram finalizadas
  const checkOsStatus = useCallback(async (currentRompimentos: CtoRompimento[]) => {
    const ativos = currentRompimentos.filter((r) => !r.finalizado);
    if (ativos.length === 0) return;

    setChecking(true);
    try {
      const ids = ativos.map((r) => r.osId).join(",");
      const res = await fetch(`/api/cto-status?osIds=${encodeURIComponent(ids)}`);
      if (!res.ok) return;

      const data: { results: OSStatusResult[] } = await res.json();

      const finalizadas = new Set(
        data.results
          .filter((r) => r.status === "F")
          .map((r) => String(r.id))
      );

      if (finalizadas.size === 0) return;

      const updated = currentRompimentos.map((r) =>
        !r.finalizado && finalizadas.has(r.osId)
          ? { ...r, finalizado: true }
          : r
      );

      setRompimentos(updated);
      saveRompimentosToStorage(updated);
      setLastCheck(new Date());
    } catch (err) {
      console.error("Erro ao verificar status:", err);
    } finally {
      setChecking(false);
    }
  }, []);

  // Polling a cada 30 segundos
  useEffect(() => {
    const rompimentosAtuais = getRompimentosFromStorage();
    checkOsStatus(rompimentosAtuais);

    const interval = setInterval(() => {
      const current = getRompimentosFromStorage();
      setRompimentos(current);
      checkOsStatus(current);
    }, 30000);

    return () => clearInterval(interval);
  }, [checkOsStatus]);

  const confirmarRestabelecido = (id: string) => {
    const updated = rompimentos.filter((r) => r.id !== id);
    setRompimentos(updated);
    saveRompimentosToStorage(updated);
  };

  const removerRompimento = (id: string) => {
    const updated = rompimentos.filter((r) => r.id !== id);
    setRompimentos(updated);
    saveRompimentosToStorage(updated);
  };

  const ativos = rompimentos.filter((r) => !r.finalizado);
  const pendentesConfirmacao = rompimentos.filter((r) => r.finalizado);

  const formatarData = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header com botao */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {rompimentos.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <RefreshCw className={`h-3 w-3 ${checking ? "animate-spin" : ""}`} />
              {lastCheck
                ? `Verificado: ${lastCheck.toLocaleTimeString("pt-BR")}`
                : "Verificando..."}
            </div>
          )}
        </div>
        <CtoRompimentoModal onAdded={loadFromStorage} />
      </div>

      {/* Estado vazio */}
      {rompimentos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Cable className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground font-medium">Nenhum rompimento de CTO registrado</p>
          <p className="text-sm text-muted-foreground/60 mt-1">
            Clique em "Rompimento de CTO" para registrar um novo rompimento
          </p>
        </div>
      )}

      {/* Cards pendentes de confirmacao - aparecem no topo com destaque */}
      {pendentesConfirmacao.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-emerald-400">
              O.S. Finalizada — Confirmar Restabelecimento
            </h3>
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs">
              {pendentesConfirmacao.length}
            </Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pendentesConfirmacao.map((r) => (
              <Card
                key={r.id}
                className="border-emerald-500/40 bg-emerald-500/5 ring-1 ring-emerald-500/20 animate-pulse"
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0" />
                      O.S. {r.osId}
                    </CardTitle>
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">
                      Finalizada
                    </Badge>
                  </div>
                  <CardDescription className="flex items-center gap-1 text-xs pt-1">
                    <User className="h-3 w-3" />
                    {r.clienteNome}
                    <span className="text-muted-foreground/50 ml-1">(ID: {r.clienteId})</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Box className="h-3 w-3 shrink-0" />
                    Ramal: <span className="text-foreground font-medium ml-1">{r.ctoRamal}</span>
                    <span className="mx-2 text-muted-foreground/30">|</span>
                    Caixa: <span className="text-foreground font-medium ml-1">{r.ctoCaixa}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 shrink-0" />
                    {formatarData(r.criadoEm)}
                  </div>
                  <Button
                    size="sm"
                    className="w-full bg-emerald-500 text-white hover:bg-emerald-600 text-xs"
                    onClick={() => confirmarRestabelecido(r.id)}
                  >
                    <CheckCircle className="mr-1 h-3 w-3" />
                    Restabelecido
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Cards ativos */}
      {ativos.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Cable className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-amber-400">Rompimentos em Andamento</h3>
            <Badge variant="outline" className="border-amber-500/30 text-amber-400 text-xs">
              {ativos.length}
            </Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ativos.map((r) => (
              <Card key={r.id} className="border-amber-500/30 bg-amber-500/5">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                      O.S. {r.osId}
                    </CardTitle>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className="border-amber-500/30 text-amber-400 text-xs">
                        Ativo
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 text-muted-foreground hover:text-destructive"
                        onClick={() => removerRompimento(r.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-1 text-xs pt-1">
                    <User className="h-3 w-3" />
                    {r.clienteNome}
                    <span className="text-muted-foreground/50 ml-1">(ID: {r.clienteId})</span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Box className="h-3 w-3 shrink-0" />
                    Ramal: <span className="text-foreground font-medium ml-1">{r.ctoRamal}</span>
                    <span className="mx-2 text-muted-foreground/30">|</span>
                    Caixa: <span className="text-foreground font-medium ml-1">{r.ctoCaixa}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 shrink-0" />
                    {formatarData(r.criadoEm)}
                  </div>
                  <div className="flex items-center gap-1 pt-1">
                    <div className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-xs text-muted-foreground">
                      Aguardando finalização da O.S. no sistema...
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
