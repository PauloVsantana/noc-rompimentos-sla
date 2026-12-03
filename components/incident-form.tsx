"use client";

import { useState } from "react";
import { useIncidents } from "@/lib/incident-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Users, FileText, MapPin, Link2, Radio, Clock, Plus } from "lucide-react";

export function IncidentForm() {
  const { addIncident } = useIncidents();
  const [formData, setFormData] = useState({
    equipamento: "",
    clientes: "",
    protocolo: "",
    localizacao: "",
    linkMaps: "",
    linkSmartolt: "",
    linkInstatus: "",
    prazoMinutos: "60",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.equipamento || !formData.clientes || !formData.protocolo) {
      return;
    }

    setIsSubmitting(true);
    try {
      await addIncident({
        equipamento: formData.equipamento,
        clientes: parseInt(formData.clientes) || 0,
        protocolo: formData.protocolo,
        localizacao: formData.localizacao,
        linkMaps: formData.linkMaps,
        linkSmartolt: formData.linkSmartolt,
        linkInstatus: formData.linkInstatus,
        prazoMinutos: parseInt(formData.prazoMinutos) || 60,
      });

      setFormData({
        equipamento: "",
        clientes: "",
        protocolo: "",
        localizacao: "",
        linkMaps: "",
        linkSmartolt: "",
        linkInstatus: "",
        prazoMinutos: "60",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold">
          <Plus className="h-5 w-5 text-primary" />
          Novo Incidente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="equipamento" className="flex items-center gap-2 text-sm">
                <Settings className="h-4 w-4 text-muted-foreground" />
                Equipamento
              </Label>
              <Input
                id="equipamento"
                placeholder="Ex: OLT-CENTRO Board 2 Porta 4"
                value={formData.equipamento}
                onChange={(e) => setFormData({ ...formData, equipamento: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="clientes" className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-muted-foreground" />
                Clientes Afetados
              </Label>
              <Input
                id="clientes"
                type="number"
                placeholder="Ex: 150"
                value={formData.clientes}
                onChange={(e) => setFormData({ ...formData, clientes: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="protocolo" className="flex items-center gap-2 text-sm">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Protocolo O.S
              </Label>
              <Input
                id="protocolo"
                placeholder="Ex: OS-2024-001234"
                value={formData.protocolo}
                onChange={(e) => setFormData({ ...formData, protocolo: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="localizacao" className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                Localização
              </Label>
              <Input
                id="localizacao"
                placeholder="Ex: Rua das Flores, 123 - Centro"
                value={formData.localizacao}
                onChange={(e) => setFormData({ ...formData, localizacao: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkMaps" className="flex items-center gap-2 text-sm">
                <Link2 className="h-4 w-4 text-muted-foreground" />
                Link Google Maps
              </Label>
              <Input
                id="linkMaps"
                placeholder="https://maps.google.com/..."
                value={formData.linkMaps}
                onChange={(e) => setFormData({ ...formData, linkMaps: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkSmartolt" className="flex items-center gap-2 text-sm">
                <Link2 className="h-4 w-4 text-muted-foreground" />
                Link SmartOLT
              </Label>
              <Input
                id="linkSmartolt"
                placeholder="https://smartolt.com/..."
                value={formData.linkSmartolt}
                onChange={(e) => setFormData({ ...formData, linkSmartolt: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="linkInstatus" className="flex items-center gap-2 text-sm">
                <Radio className="h-4 w-4 text-muted-foreground" />
                Link Instatus
              </Label>
              <Input
                id="linkInstatus"
                placeholder="https://instatus.com/..."
                value={formData.linkInstatus}
                onChange={(e) => setFormData({ ...formData, linkInstatus: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prazo" className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Prazo Estimado (minutos)
              </Label>
              <Input
                id="prazo"
                type="number"
                placeholder="Ex: 60"
                value={formData.prazoMinutos}
                onChange={(e) => setFormData({ ...formData, prazoMinutos: e.target.value })}
                className="bg-secondary border-border"
              />
            </div>
          </div>

          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            {isSubmitting ? "Registrando..." : "Registrar Incidente"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
