"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import useSWR from "swr";
import { useIncidents, type Incident } from "@/lib/incident-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Calendar,
  Clock,
  CheckCircle2,
  User,
  Tag,
  AlertCircle,
  MapPin,
  FileText,
  Upload,
  X,
  ImageIcon,
} from "lucide-react";

interface ChamadoData {
  chamado: {
    id: number;
    dataAbertura: string;
    dataAgenda: string | null;
    dataFechamento: string | null;
    assunto: string;
    funcionario: string | null;
    status: string;
    cliente: string | null;
    cidade: string | null;
  };
}

const fetcher = (url: string) =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error("Chamado nao encontrado");
    return res.json();
  });

interface ChamadoModalProps {
  protocolo: string;
  children: React.ReactNode;
}

export function ChamadoModal({ protocolo, children }: ChamadoModalProps) {
  const [open, setOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [localPrintZabbix, setLocalPrintZabbix] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { incidents, updateIncidentPrint } = useIncidents();

  // Encontra o incidente com base no protocolo
  const currentIncident = incidents.find(inc => inc.protocolo === protocolo);

  // Sincroniza o estado local com o armazenamento persistente
  useEffect(() => {
    if (currentIncident?.printZabbix) {
      setLocalPrintZabbix(currentIncident.printZabbix);
    }
  }, [currentIncident?.printZabbix]);

  const handleImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        setLocalPrintZabbix(base64);
        // Salva no armazenamento persistente se houver incidente
        if (currentIncident?.id) {
          await updateIncidentPrint(currentIncident.id, base64);
        }
      };
      reader.readAsDataURL(file);
    },
    [currentIncident?.id, updateIncidentPrint]
  );

  // Ctrl+V paste global quando o modal está aberto
  useEffect(() => {
    if (!open) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) handleImageFile(file);
          break;
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [open, handleImageFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  };

  const handleRemovePrint = async () => {
    setLocalPrintZabbix(null);
    if (currentIncident?.id) {
      await updateIncidentPrint(currentIncident.id, null);
    }
  };

  // O protocolo pode conter varios valores separados por virgula
  // (ex.: "202606213331, 202606213361"). Para abrir o chamado no IXC usamos
  // o primeiro protocolo valido e codificamos a URL.
  const primaryProtocolo = (protocolo || "")
    .split(/[,;]+/)
    .map((p) => p.trim())
    .filter(Boolean)[0];

  const { data, error, isLoading } = useSWR<ChamadoData>(
    open && primaryProtocolo
      ? `/api/chamado/${encodeURIComponent(primaryProtocolo)}`
      : null,
    fetcher
  );

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "F":
        return { label: "Finalizado", color: "text-primary" };
      case "A":
        return { label: "Aberto", color: "text-warning" };
      case "E":
        return { label: "Em Andamento", color: "text-chart-2" };
      default:
        return { label: status, color: "text-muted-foreground" };
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            Detalhes do Chamado #{protocolo}
          </DialogTitle>
          <DialogDescription>
            Informacoes do chamado obtidas do sistema IXC
          </DialogDescription>
        </DialogHeader>

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Spinner className="h-8 w-8" />
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center gap-2 py-8 text-destructive">
            <AlertCircle className="h-8 w-8" />
            <p>Chamado nao encontrado no sistema</p>
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <div className="grid gap-3">
              <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                <FileText className="mt-0.5 h-5 w-5 text-chart-2" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    Status
                  </p>
                  <p className={`font-semibold ${getStatusLabel(data.chamado.status).color}`}>
                    {getStatusLabel(data.chamado.status).label}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                <Calendar className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Data de Abertura
                  </p>
                  <p className="text-foreground">{data.chamado.dataAbertura}</p>
                </div>
              </div>

              {data.chamado.dataAgenda && (
                <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                  <Clock className="mt-0.5 h-5 w-5 text-warning" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Data do Agendamento
                    </p>
                    <p className="text-foreground">{data.chamado.dataAgenda}</p>
                  </div>
                </div>
              )}

              {data.chamado.dataFechamento && (
                <div className="flex items-start gap-3 rounded-lg bg-primary/10 p-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Data de Finalizacao
                    </p>
                    <p className="text-foreground">
                      {data.chamado.dataFechamento}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                <Tag className="mt-0.5 h-5 w-5 text-chart-2" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Assunto
                  </p>
                  <p className="text-foreground">
                    {data.chamado.assunto || "Nao informado"}
                  </p>
                </div>
              </div>

              {data.chamado.funcionario && (
                <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                  <User className="mt-0.5 h-5 w-5 text-chart-5" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Tecnico Responsavel
                    </p>
                    <span className="inline-block mt-1 rounded-full bg-chart-5/20 px-3 py-1 text-sm text-chart-5">
                      {data.chamado.funcionario}
                    </span>
                  </div>
                </div>
              )}

              {data.chamado.cliente && (
                <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                  <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Cliente
                    </p>
                    <p className="text-foreground">{data.chamado.cliente}</p>
                  </div>
                </div>
              )}

              {data.chamado.cidade && (
                <div className="flex items-start gap-3 rounded-lg bg-secondary/50 p-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      Cidade
                    </p>
                    <p className="text-foreground">{data.chamado.cidade}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Upload Print Zabbix - Sincronizado com o storage persistente */}
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <ImageIcon className="h-4 w-4 text-chart-2" />
                Print Zabbix - Hora do Alerta
              </p>

              {localPrintZabbix ? (
                <div className="relative rounded-lg overflow-hidden border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={localPrintZabbix}
                    alt="Print Zabbix"
                    className="w-full object-contain max-h-64"
                  />
                  <button
                    onClick={handleRemovePrint}
                    className="absolute top-2 right-2 rounded-full bg-destructive p-1 text-destructive-foreground shadow hover:bg-destructive/80 transition-colors"
                    aria-label="Remover imagem"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                    isDragging
                      ? "border-primary bg-primary/10"
                      : "border-border bg-secondary/30 hover:border-primary/50 hover:bg-secondary/60"
                  }`}
                >
                  <Upload className="h-7 w-7 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Solte a imagem aqui ou clique para selecionar
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Ou cole com{" "}
                      <kbd className="rounded border border-border bg-secondary px-1 py-0.5 font-mono text-xs">
                        Ctrl+V
                      </kbd>
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
