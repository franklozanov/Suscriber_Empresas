import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Settings, Save } from "lucide-react";

interface SystemConfig {
  consecutiveDigits: number;
}

export default function SystemConfigPage() {
  const { toast } = useToast();
  const [selectedDigits, setSelectedDigits] = useState<number>(4);

  const { data: config, isLoading } = useQuery<SystemConfig>({
    queryKey: ["/api/system-config"],
  });

  useEffect(() => {
    if (config) {
      setSelectedDigits(config.consecutiveDigits);
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: async (consecutiveDigits: number) => {
      const res = await apiRequest("PATCH", "/api/system-config", { consecutiveDigits });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system-config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/consecutives/available"] });
      toast({
        title: "Configuración actualizada",
        description: "El número de dígitos de consecutivo ha sido actualizado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar la configuración",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateConfigMutation.mutate(selectedDigits);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando configuración...</p>
      </div>
    );
  }

  const maxConsecutives = Math.pow(10, selectedDigits);
  const currentDigits = config?.consecutiveDigits || 4;
  const hasChanges = selectedDigits !== currentDigits;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Settings className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Configuración del Sistema</h1>
              <p className="text-muted-foreground">
                Administra la configuración global del sistema
              </p>
            </div>
          </div>
        </div>

        <Card data-testid="card-consecutive-config">
          <CardHeader>
            <CardTitle>Configuración de Consecutivos</CardTitle>
            <CardDescription>
              Define el número de dígitos para los consecutivos de suscripciones
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <Label className="text-base font-medium">
                Número de dígitos del consecutivo
              </Label>
              <RadioGroup
                value={selectedDigits.toString()}
                onValueChange={(value) => setSelectedDigits(parseInt(value))}
                className="space-y-3"
              >
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="2" id="digits-2" data-testid="radio-digits-2" />
                  <Label htmlFor="digits-2" className="flex items-center justify-between flex-1 cursor-pointer">
                    <span>2 dígitos (00-99)</span>
                    <span className="text-sm text-muted-foreground">
                      Máximo: 100 consecutivos
                    </span>
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="3" id="digits-3" data-testid="radio-digits-3" />
                  <Label htmlFor="digits-3" className="flex items-center justify-between flex-1 cursor-pointer">
                    <span>3 dígitos (000-999)</span>
                    <span className="text-sm text-muted-foreground">
                      Máximo: 1,000 consecutivos
                    </span>
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="4" id="digits-4" data-testid="radio-digits-4" />
                  <Label htmlFor="digits-4" className="flex items-center justify-between flex-1 cursor-pointer">
                    <span>4 dígitos (0000-9999)</span>
                    <span className="text-sm text-muted-foreground">
                      Máximo: 10,000 consecutivos
                    </span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="rounded-lg bg-muted p-4 space-y-2">
              <h4 className="font-medium text-sm">Información importante:</h4>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>
                  El cambio afectará únicamente a las nuevas suscripciones
                </li>
                <li>
                  Las suscripciones existentes mantendrán sus consecutivos actuales
                </li>
                <li>
                  Con {selectedDigits} dígitos, podrás asignar hasta {maxConsecutives.toLocaleString()} consecutivos únicos
                </li>
              </ul>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                onClick={handleSave}
                disabled={!hasChanges || updateConfigMutation.isPending}
                data-testid="button-save-config"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
