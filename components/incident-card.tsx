"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useIncidents, type Incident } from "@/lib/incident-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Settings,
  Users,
  FileText,
  MapPin,
  Link2,
  Radio,
  Clock,
  CheckCircle,
  Plus,
  Download,
  AlertTriangle,
  ExternalLink,
  Zap,
  Copy,
  Check,
  Upload,
  X,
  ImageIcon,
  Trash2,
} from "lucide-react";
import { toPng } from "html-to-image";
import { ChamadoModal } from "./chamado-modal";

interface IncidentCardProps {
  incident: Incident;
}

export function IncidentCard({ incident }: IncidentCardProps) {
  const { extendDeadline, finishIncident, updateIncidentPrint, removeIncident } = useIncidents();
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [newPrazo, setNewPrazo] = useState("30");
  const [dialogOpen, setDialogOpen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // O conteudo base64 do print nao vem mais na lista (campo hasPrint indica se existe).
  // Carregamos a imagem sob demanda apenas quando o card tem print, evitando
  // trafegar megabytes a cada atualizacao da lista.
  const [printSrc, setPrintSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!incident.hasPrint) {
      setPrintSrc(null);
      return;
    }
    // Se ja temos a imagem em memoria (ex.: acabou de fazer upload), nao busca de novo.
    if (printSrc) return;

    fetch(`/api/incidents/${incident.id}/print`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.printZabbix) setPrintSrc(data.printZabbix);
      })
      .catch((err) => console.error("Erro ao carregar print:", err));

    return () => {
      cancelled = true;
    };
  }, [incident.id, incident.hasPrint, printSrc]);

  useEffect(() => {
    if (incident.status === "finalizado") return;

    const updateTime = () => {
      const now = Date.now();
      const remaining = Math.max(0, incident.prazoFinal - now);
      setTimeLeft(remaining);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [incident.prazoFinal, incident.status]);

  // A verificacao automatica de fechamento da O.S. agora e feita de forma
  // centralizada e em lote no IncidentProvider (uma unica requisicao a cada 30s),
  // em vez de cada card abrir sua propria conexao MySQL.

  const minutosRestantes = Math.floor(timeLeft / 60000);

  const getStatusStyles = useCallback(() => {
    if (incident.status === "finalizado") {
      return {
        card: "bg-gradient-to-br from-emerald-500/10 to-green-600/5 border-emerald-500/30",
        badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
        timer: "text-emerald-400",
        glow: "shadow-emerald-500/20",
      };
    }
    if (minutosRestantes <= 5) {
      return {
        card: "bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/50 animate-pulse",
        badge: "bg-red-500/20 text-red-400 border-red-500/30",
        timer: "text-red-400",
        glow: "shadow-red-500/30",
      };
    }
    if (minutosRestantes <= 20) {
      return {
        card: "bg-gradient-to-br from-amber-500/15 to-orange-600/10 border-amber-500/40",
        badge: "bg-amber-500/20 text-amber-400 border-amber-500/30",
        timer: "text-amber-400",
        glow: "shadow-amber-500/20",
      };
    }
    return {
      card: "bg-gradient-to-br from-cyan-500/10 to-blue-600/5 border-cyan-500/30",
      badge: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
      timer: "text-cyan-400",
      glow: "shadow-cyan-500/20",
    };
  }, [incident.status, minutosRestantes]);

  const styles = getStatusStyles();

  const [isExtending, setIsExtending] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Exclusao protegida por senha (conferida no servidor, variavel DELETE_PASSWORD)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    setDeleteError("");
    try {
      await removeIncident(incident.id, deletePassword);
      setDeleteDialogOpen(false);
      setDeletePassword("");
    } catch (e) {
      setDeleteError(e instanceof Error && e.message === "senha" ? "Senha incorreta." : "Erro ao excluir. Tente novamente.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleImageFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setPrintSrc(base64); // exibe imediatamente
      await updateIncidentPrint(incident.id, base64);
    };
    reader.readAsDataURL(file);
  }, [incident.id, updateIncidentPrint]);

  const handleRemovePrint = useCallback(async () => {
    setPrintSrc(null);
    await updateIncidentPrint(incident.id, null);
  }, [incident.id, updateIncidentPrint]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  };

  // Ctrl+V paste
  useEffect(() => {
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
  }, [handleImageFile]);

  const handleExtend = async () => {
    setIsExtending(true);
    try {
      await extendDeadline(incident.id, parseInt(newPrazo) || 30);
      setDialogOpen(false);
    } finally {
      setIsExtending(false);
    }
  };

  const handleFinish = async () => {
    setIsFinishing(true);
    try {
      await finishIncident(incident.id);
    } finally {
      setIsFinishing(false);
    }
  };

  const handleDownloadImage = async () => {
    if (!exportRef.current) return;

    try {
      exportRef.current.style.position = "fixed";
      exportRef.current.style.left = "0";
      exportRef.current.style.top = "0";
      exportRef.current.style.zIndex = "-1";
      exportRef.current.style.opacity = "1";
      exportRef.current.style.display = "block";
      
      await new Promise((resolve) => setTimeout(resolve, 300));

      const dataUrl = await toPng(exportRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: "#0f172a",
        cacheBust: true,
        skipFonts: true,
      });

      exportRef.current.style.display = "none";
      exportRef.current.style.position = "fixed";
      exportRef.current.style.left = "-9999px";

      const link = document.createElement("a");
      link.download = `incidente-${incident.protocolo}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Erro ao gerar imagem:", error);
      if (exportRef.current) {
        exportRef.current.style.display = "none";
        exportRef.current.style.left = "-9999px";
      }
    }
  };

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleCopyText = async () => {
    const text = `*INCIDENTE: ROMPIMENTO*

*EQUIPAMENTOS:* ${incident.equipamento}
*CLIENTES AFETADOS:* ${incident.clientes}
*PROTOCOLO DA O.S:* ${incident.protocolo}
*LOCALIZACAO:* ${incident.localizacao || "Nao informado"}
${incident.linkMaps ? `*MAPS:* ${incident.linkMaps}` : ""}
${incident.linkSmartolt ? `*SMARTOLT:* ${incident.linkSmartolt}` : ""}
${incident.linkInstatus ? `*ACOMPANHAMENTO:* ${incident.linkInstatus}` : ""}`.trim();

    try {
      // Verifica se a API clipboard está disponível
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback para navegadores/contextos sem suporte à API clipboard
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Erro ao copiar:", error);
    }
  };

  return (
    <>
      <Card
        ref={cardRef}
        className={`border-2 transition-all duration-300 shadow-lg ${styles.card} ${styles.glow}`}
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${styles.badge}`}>
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Rompimento
              </span>
            </div>
            <div className={`flex items-center gap-2 font-mono text-2xl font-bold ${styles.timer}`}>
              {incident.status === "finalizado" ? (
                <span className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-5 w-5" />
                  Restabelecido
                </span>
              ) : (
                <>
                  <Clock className="h-5 w-5" />
                  <span>{formatTime(timeLeft)}</span>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
              <div className="p-2 rounded-lg bg-cyan-500/10">
                <Settings className="h-4 w-4 text-cyan-400" />
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Equipamento</span>
                <p className="font-medium text-white">{incident.equipamento}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <div className="p-2 rounded-lg bg-amber-500/10">
                  <Users className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Clientes</span>
                  <p className="font-bold text-xl text-white">{incident.clientes}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <div className="p-2 rounded-lg bg-emerald-500/10">
                  <FileText className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Protocolo</span>
                  <ChamadoModal protocolo={incident.protocolo}>
                    <button className="flex items-center gap-1 font-bold text-emerald-400 hover:text-emerald-300 transition-colors">
                      {incident.protocolo}
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </ChamadoModal>
                </div>
              </div>
            </div>

            {incident.localizacao && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <div className="p-2 rounded-lg bg-rose-500/10">
                  <MapPin className="h-4 w-4 text-rose-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-muted-foreground">Localizacao</span>
                  <p className="font-medium text-white truncate">{incident.localizacao}</p>
                </div>
              </div>
            )}
          </div>

          {(incident.linkMaps || incident.linkSmartolt || incident.linkInstatus) && (
            <div className="flex flex-wrap gap-2">
              {incident.linkMaps && (
                <a
                  href={incident.linkMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
                >
                  <MapPin className="h-3 w-3" />
                  Google Maps
                </a>
              )}
              {incident.linkSmartolt && (
                <a
                  href={incident.linkSmartolt}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500/20 transition-colors"
                >
                  <Link2 className="h-3 w-3" />
                  SmartOLT
                </a>
              )}
              {incident.linkInstatus && (
                <a
                  href={incident.linkInstatus}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-violet-500/10 text-violet-400 border border-violet-500/20 hover:bg-violet-500/20 transition-colors"
                >
                  <Radio className="h-3 w-3" />
                  Instatus
                </a>
              )}
            </div>
          )}

          {/* Print Zabbix - Hora do Alerta */}
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ImageIcon className="h-4 w-4 text-cyan-400" />
              Print Zabbix - Hora do Alerta
            </p>

            {printSrc ? (
              <div className="relative rounded-lg overflow-hidden border border-slate-700/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={printSrc}
                  alt="Print Zabbix"
                  className="w-full object-contain max-h-64"
                />
                {incident.status === "ativo" && (
                  <button
                    onClick={handleRemovePrint}
                    className="absolute top-2 right-2 rounded-full bg-red-500 p-1 text-white shadow hover:bg-red-600 transition-colors"
                    aria-label="Remover imagem"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : incident.hasPrint ? (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700/50 bg-slate-800/30 p-6 text-center">
                <ImageIcon className="h-5 w-5 text-slate-500 animate-pulse" />
                <p className="text-sm text-slate-500">Carregando print...</p>
              </div>
            ) : incident.status === "ativo" ? (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                  isDragging
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-slate-700/50 bg-slate-800/30 hover:border-emerald-500/50 hover:bg-slate-800/50"
                }`}
              >
                <Upload className="h-7 w-7 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Solte a imagem aqui ou clique para selecionar
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Ou cole com{" "}
                    <kbd className="rounded border border-slate-700 bg-slate-800 px-1 py-0.5 font-mono text-xs">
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
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700/50 bg-slate-800/30 p-4 text-center">
                <ImageIcon className="h-5 w-5 text-slate-500" />
                <p className="text-sm text-slate-500">Nenhum print anexado</p>
              </div>
            )}
          </div>

          {incident.status === "ativo" && (
            <div className="flex gap-2 pt-2">
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 border-slate-600 hover:bg-slate-700">
                    <Plus className="mr-1 h-4 w-4" />
                    Novo Prazo
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-700">
                  <DialogHeader>
                    <DialogTitle>Estender Prazo</DialogTitle>
                    <DialogDescription>
                      Defina um novo prazo em minutos para este incidente.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Novo prazo (minutos)</label>
                      <Input
                        type="number"
                        value={newPrazo}
                        onChange={(e) => setNewPrazo(e.target.value)}
                        placeholder="30"
                        className="bg-slate-800 border-slate-700"
                      />
                    </div>
                    <Button onClick={handleExtend} disabled={isExtending} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      {isExtending ? "Salvando..." : "Confirmar"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Button
                size="sm"
                className="flex-1 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white shadow-lg shadow-emerald-500/20"
                onClick={handleFinish}
                disabled={isFinishing}
              >
                <Zap className="mr-1 h-4 w-4" />
                {isFinishing ? "Salvando..." : "Restabelecido"}
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleCopyText} 
                className={`border-slate-600 hover:bg-slate-700 ${copied ? "bg-emerald-500/20 border-emerald-500/50" : ""}`}
                title="Copiar texto com links"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadImage} className="border-slate-600 hover:bg-slate-700" title="Baixar imagem">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Excluir incidente - protegido por senha */}
          <div className="pt-2">
            <Dialog
              open={deleteDialogOpen}
              onOpenChange={(open) => {
                setDeleteDialogOpen(open);
                if (!open) {
                  setDeletePassword("");
                  setDeleteError("");
                }
              }}
            >
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-red-500/40 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 className="mr-1 h-4 w-4" />
                  Excluir
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-700">
                <DialogHeader>
                  <DialogTitle>Excluir incidente</DialogTitle>
                  <DialogDescription>
                    Esta acao e permanente e remove todas as informacoes deste incidente. Digite a senha para confirmar.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Senha</label>
                    <Input
                      type="password"
                      value={deletePassword}
                      onChange={(e) => {
                        setDeletePassword(e.target.value);
                        if (deleteError) setDeleteError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleDelete();
                      }}
                      placeholder="Digite a senha"
                      className="bg-slate-800 border-slate-700"
                      autoFocus
                    />
                    {deleteError && (
                      <p className="text-sm text-red-400">{deleteError}</p>
                    )}
                  </div>
                  <Button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    {isDeleting ? "Excluindo..." : "Excluir definitivamente"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Hidden export template */}
      <div
        ref={exportRef}
        style={{
          display: "none",
          position: "fixed",
          left: "-9999px",
          top: "0",
          width: "600px",
          padding: "24px",
          backgroundColor: "#0f172a",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div
          style={{
            backgroundColor: "rgba(30,41,59,0.8)",
            borderRadius: "16px",
            padding: "24px",
            border: "1px solid rgba(100,116,139,0.3)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "20px",
              paddingBottom: "16px",
              borderBottom: "2px solid rgba(239,68,68,0.3)",
            }}
          >
            <div style={{ 
              padding: "8px", 
              backgroundColor: "rgba(239,68,68,0.2)", 
              borderRadius: "8px" 
            }}>
              <span style={{ fontSize: "24px", color: "#ef4444" }}>!</span>
            </div>
            <span
              style={{
                color: "#ef4444",
                fontWeight: "bold",
                fontSize: "20px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              INCIDENTE: ROMPIMENTO
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ 
              padding: "12px 16px", 
              backgroundColor: "rgba(15,23,42,0.6)", 
              borderRadius: "8px",
              border: "1px solid rgba(100,116,139,0.2)"
            }}>
              <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>EQUIPAMENTOS</span>
              <span style={{ color: "#ffffff", fontWeight: "600", fontSize: "16px" }}>{incident.equipamento}</span>
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <div style={{ 
                flex: 1,
                padding: "12px 16px", 
                backgroundColor: "rgba(15,23,42,0.6)", 
                borderRadius: "8px",
                border: "1px solid rgba(100,116,139,0.2)"
              }}>
                <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>CLIENTES AFETADOS</span>
                <span style={{ color: "#fbbf24", fontWeight: "bold", fontSize: "24px" }}>{incident.clientes}</span>
              </div>
              <div style={{ 
                flex: 1,
                padding: "12px 16px", 
                backgroundColor: "rgba(15,23,42,0.6)", 
                borderRadius: "8px",
                border: "1px solid rgba(100,116,139,0.2)"
              }}>
                <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>PROTOCOLO O.S</span>
                <span style={{ color: "#22c55e", fontWeight: "bold", fontSize: "24px" }}>{incident.protocolo}</span>
              </div>
            </div>
            <div style={{ 
              padding: "12px 16px", 
              backgroundColor: "rgba(15,23,42,0.6)", 
              borderRadius: "8px",
              border: "1px solid rgba(100,116,139,0.2)"
            }}>
              <span style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>LOCALIZACAO</span>
              <span style={{ color: "#ffffff", fontWeight: "600", fontSize: "14px" }}>{incident.localizacao || "Nao informado"}</span>
            </div>
            {incident.linkMaps && (
              <div style={{ 
                padding: "12px 16px", 
                backgroundColor: "rgba(34,197,94,0.1)", 
                borderRadius: "8px",
                border: "1px solid rgba(34,197,94,0.2)"
              }}>
                <span style={{ fontSize: "12px", color: "#22c55e", display: "block", marginBottom: "4px" }}>GOOGLE MAPS</span>
                <span style={{ color: "#22c55e", fontSize: "12px", wordBreak: "break-all" }}>{incident.linkMaps}</span>
              </div>
            )}
            {incident.linkSmartolt && (
              <div style={{ 
                padding: "12px 16px", 
                backgroundColor: "rgba(6,182,212,0.1)", 
                borderRadius: "8px",
                border: "1px solid rgba(6,182,212,0.2)"
              }}>
                <span style={{ fontSize: "12px", color: "#06b6d4", display: "block", marginBottom: "4px" }}>SMARTOLT</span>
                <span style={{ color: "#06b6d4", fontSize: "12px", wordBreak: "break-all" }}>{incident.linkSmartolt}</span>
              </div>
            )}
            {incident.linkInstatus && (
              <div style={{ 
                padding: "12px 16px", 
                backgroundColor: "rgba(139,92,246,0.1)", 
                borderRadius: "8px",
                border: "1px solid rgba(139,92,246,0.2)"
              }}>
                <span style={{ fontSize: "12px", color: "#8b5cf6", display: "block", marginBottom: "4px" }}>ACOMPANHAMENTO INSTATUS</span>
                <span style={{ color: "#8b5cf6", fontSize: "12px", wordBreak: "break-all" }}>{incident.linkInstatus}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
