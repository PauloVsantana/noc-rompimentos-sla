"use client";

import { createContext, useContext, useCallback, useEffect, useRef, type ReactNode } from "react";
import useSWR, { mutate } from "swr";

export interface Incident {
  id: string;
  equipamento: string;
  clientes: number;
  protocolo: string;
  localizacao: string;
  linkMaps: string;
  linkSmartolt: string;
  linkInstatus: string;
  prazoMinutos: number;
  criadoEm: number;
  prazoFinal: number;
  status: "ativo" | "finalizado";
  finalizadoEm?: number;
  // O conteudo base64 do print NAO vem mais na lista (evita estouro de memoria).
  // hasPrint indica se existe print; o conteudo e carregado sob demanda no card.
  hasPrint?: boolean;
  printZabbix?: string;
}

interface IncidentContextType {
  incidents: Incident[];
  isLoading: boolean;
  error: Error | undefined;
  addIncident: (incident: Omit<Incident, "id" | "criadoEm" | "prazoFinal" | "status">) => Promise<void>;
  extendDeadline: (id: string, minutosAdicionais: number) => Promise<void>;
  finishIncident: (id: string) => Promise<void>;
  removeIncident: (id: string, senha: string) => Promise<void>;
  updateIncidentPrint: (id: string, printZabbix: string | null) => Promise<void>;
  refreshIncidents: () => void;
}

const IncidentContext = createContext<IncidentContextType | undefined>(undefined);

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("Erro ao buscar dados");
  }
  return res.json();
};

export function IncidentProvider({ children }: { children: ReactNode }) {
  const { data: incidents = [], isLoading, error } = useSWR<Incident[]>(
    "/api/incidents",
    fetcher,
    {
      refreshInterval: 15000, // Atualiza a cada 15s (reduz carga de memoria/rede)
      revalidateOnFocus: true,
      dedupingInterval: 10000,
    }
  );

  const refreshIncidents = useCallback(() => {
    mutate("/api/incidents");
  }, []);

  const addIncident = useCallback(async (data: Omit<Incident, "id" | "criadoEm" | "prazoFinal" | "status">) => {
    await fetch("/api/incidents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    refreshIncidents();
  }, [refreshIncidents]);

  const extendDeadline = useCallback(async (id: string, minutosAdicionais: number) => {
    await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "extend", minutosAdicionais }),
    });
    refreshIncidents();
  }, [refreshIncidents]);

  const finishIncident = useCallback(async (id: string) => {
    const res = await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "finish" }),
    });
    if (!res.ok) {
      console.error("[incidents] Falha ao finalizar incidente:", res.status);
      throw new Error("Falha ao finalizar incidente");
    }
    refreshIncidents();
  }, [refreshIncidents]);

  const removeIncident = useCallback(async (id: string, senha: string) => {
    const res = await fetch(`/api/incidents/${id}`, {
      method: "DELETE",
      headers: { "X-Delete-Password": senha },
    });
    if (res.status === 401) throw new Error("senha");
    if (!res.ok) throw new Error("erro");
    refreshIncidents();
  }, [refreshIncidents]);

  const updateIncidentPrint = useCallback(async (id: string, printZabbix: string | null) => {
    await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "updatePrint", printZabbix }),
    });
    refreshIncidents();
  }, [refreshIncidents]);

  // Verificacao centralizada do status das O.S. ativas no IXC.
  // Faz UMA unica requisicao em lote a cada 30s (antes era 1 por card),
  // reduzindo conexoes MySQL e uso de memoria no servidor.
  const incidentsRef = useRef<Incident[]>(incidents);
  incidentsRef.current = incidents;

  useEffect(() => {
    let cancelled = false;

    const checkStatuses = async () => {
      const ativos = incidentsRef.current.filter((inc) => inc.status === "ativo");
      if (ativos.length === 0) return;

      // O campo protocolo pode conter VARIOS protocolos separados por virgula
      // (ex.: "202606213331, 202606213361"). Quebramos em protocolos individuais
      // para que cada O.S. possa ser localizada no MySQL.
      const splitProtocolos = (protocolo: string): string[] =>
        (protocolo || "")
          .split(/[,;]+/)
          .map((p) => p.trim())
          .filter(Boolean);

      const protocolos = Array.from(
        new Set(ativos.flatMap((inc) => splitProtocolos(inc.protocolo)))
      );
      if (protocolos.length === 0) return;

      try {
        const res = await fetch("/api/check-os-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ protocolos }),
        });
        if (!res.ok || cancelled) return;

        const data = await res.json();
        const statuses: Record<string, { isClosed: boolean }> = data?.statuses ?? {};

        // Um incidente so e finalizado quando TODAS as suas O.S. estiverem
        // fechadas (e ao menos uma foi encontrada no MySQL).
        const fechados = ativos.filter((inc) => {
          const protos = splitProtocolos(inc.protocolo);
          if (protos.length === 0) return false;
          return protos.every((p) => statuses[p]?.isClosed === true);
        });
        if (fechados.length === 0) return;

        for (const inc of fechados) {
          if (cancelled) break;
          await fetch(`/api/incidents/${inc.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "finish" }),
          });
        }
        if (!cancelled) refreshIncidents();
      } catch (err) {
        console.error("Erro ao verificar status das O.S. em lote:", err);
      }
    };

    checkStatuses();
    const interval = setInterval(checkStatuses, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [refreshIncidents]);

  return (
    <IncidentContext.Provider
      value={{ 
        incidents, 
        isLoading, 
        error, 
        addIncident, 
        extendDeadline, 
        finishIncident, 
        removeIncident,
        updateIncidentPrint,
        refreshIncidents,
      }}
    >
      {children}
    </IncidentContext.Provider>
  );
}

export function useIncidents() {
  const context = useContext(IncidentContext);
  if (!context) {
    throw new Error("useIncidents deve ser usado dentro de um IncidentProvider");
  }
  return context;
}
