"use client";

import { Activity, Wifi, Clock } from "lucide-react";
import { useEffect, useState } from "react";

export function Header() {
  const [time, setTime] = useState<string>("");
  const [date, setDate] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setDate(
        now.toLocaleDateString("pt-BR", {
          weekday: "long",
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl blur-lg opacity-50" />
              <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 shadow-lg">
                <Activity className="h-6 w-6 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                Dashboard N2
              </h1>
              <p className="text-xs text-muted-foreground">
                Centro de Operacoes de Rede - Infra Rompimentos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <Wifi className="h-4 w-4 text-emerald-400 animate-pulse" />
              <span className="text-sm font-medium text-emerald-400">
                Sistema Online
              </span>
            </div>

            <div className="flex flex-col items-end" suppressHydrationWarning>
              <div className="flex items-center gap-2 text-lg font-mono font-bold text-white" suppressHydrationWarning>
                <Clock className="h-4 w-4 text-cyan-400" />
                <span suppressHydrationWarning>{time || "--:--:--"}</span>
              </div>
              <span className="text-xs text-muted-foreground capitalize" suppressHydrationWarning>
                {date || "Carregando..."}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
