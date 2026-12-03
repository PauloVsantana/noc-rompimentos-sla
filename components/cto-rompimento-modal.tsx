"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Cable } from "lucide-react";

export interface CtoRompimento {
  id: string;
  osId: string;
  clienteId: string;
  clienteNome: string;
  ctoRamal: string;
  ctoCaixa: string;
  criadoEm: string;
  finalizado: boolean;
}

const STORAGE_KEY = "cto-rompimentos";

export function getRompimentosFromStorage(): CtoRompimento[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function saveRompimentosToStorage(rompimentos: CtoRompimento[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rompimentos));
}

interface CtoRompimentoModalProps {
  onAdded?: () => void;
}

export function CtoRompimentoModal({ onAdded }: CtoRompimentoModalProps) {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    osId: "",
    clienteId: "",
    clienteNome: "",
    ctoRamal: "",
    ctoCaixa: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.osId ||
      !formData.clienteId ||
      !formData.clienteNome ||
      !formData.ctoRamal ||
      !formData.ctoCaixa
    ) {
      return;
    }

    setIsSubmitting(true);

    const novoRompimento: CtoRompimento = {
      id: `cto-${Date.now()}`,
      osId: formData.osId.trim(),
      clienteId: formData.clienteId.trim(),
      clienteNome: formData.clienteNome.trim(),
      ctoRamal: formData.ctoRamal.trim(),
      ctoCaixa: formData.ctoCaixa.trim(),
      criadoEm: new Date().toISOString(),
      finalizado: false,
    };

    const existentes = getRompimentosFromStorage();
    saveRompimentosToStorage([...existentes, novoRompimento]);

    setFormData({
      osId: "",
      clienteId: "",
      clienteNome: "",
      ctoRamal: "",
      ctoCaixa: "",
    });

    setIsSubmitting(false);
    setOpen(false);
    onAdded?.();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300"
        >
          <Cable className="mr-2 h-4 w-4" />
          Rompimento de CTO
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cable className="h-5 w-5 text-amber-400" />
            Registrar Rompimento de CTO
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="osId" className="text-sm">
              ID da O.S.
            </Label>
            <Input
              id="osId"
              placeholder="Ex: 603596"
              value={formData.osId}
              onChange={(e) => setFormData({ ...formData, osId: e.target.value })}
              className="bg-secondary border-border"
              required
            />
          </div>

          <div className="grid gap-4 grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clienteId" className="text-sm">
                ID do Cliente
              </Label>
              <Input
                id="clienteId"
                placeholder="Ex: 12345"
                value={formData.clienteId}
                onChange={(e) => setFormData({ ...formData, clienteId: e.target.value })}
                className="bg-secondary border-border"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clienteNome" className="text-sm">
                Nome do Cliente
              </Label>
              <Input
                id="clienteNome"
                placeholder="Ex: Joao Silva"
                value={formData.clienteNome}
                onChange={(e) => setFormData({ ...formData, clienteNome: e.target.value })}
                className="bg-secondary border-border"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ctoRamal" className="text-sm">
                CTO Ramal
              </Label>
              <Input
                id="ctoRamal"
                placeholder="Ex: R01"
                value={formData.ctoRamal}
                onChange={(e) => setFormData({ ...formData, ctoRamal: e.target.value })}
                className="bg-secondary border-border"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ctoCaixa" className="text-sm">
                CTO Caixa
              </Label>
              <Input
                id="ctoCaixa"
                placeholder="Ex: CX-001"
                value={formData.ctoCaixa}
                onChange={(e) => setFormData({ ...formData, ctoCaixa: e.target.value })}
                className="bg-secondary border-border"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-amber-500 text-white hover:bg-amber-600"
          >
            <Cable className="mr-2 h-4 w-4" />
            {isSubmitting ? "Registrando..." : "Registrar Rompimento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
