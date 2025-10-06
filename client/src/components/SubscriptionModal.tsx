import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConsecutiveSelector } from "@/components/ConsecutiveSelector";
import { useToast } from "@/hooks/use-toast";

interface SubscriptionModalProps {
  open: boolean;
  onClose: () => void;
  product: {
    id: string;
    code: string;
    name: string;
    price: number;
    paymentFrequency: string;
    maxInstallments: number;
  } | null;
  onConfirm?: (data: {
    productId: string;
    initialPayment: number;
    installments: number;
    consecutive: string;
  }) => void;
}

const frequencyLabels: Record<string, string> = {
  daily: "diaria",
  weekly: "semanal",
  biweekly: "quincenal",
  monthly: "mensual",
};

export function SubscriptionModal({ open, onClose, product, onConfirm }: SubscriptionModalProps) {
  const [initialPayment, setInitialPayment] = useState("");
  const [installmentAmount, setInstallmentAmount] = useState(0);
  const [consecutive, setConsecutive] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (product && open) {
      const recommendedInitial = product.price / product.maxInstallments;
      setInitialPayment(recommendedInitial.toString());
    }
  }, [product, open]);

  useEffect(() => {
    if (product) {
      const initial = parseFloat(initialPayment) || 0;
      const remaining = product.price - initial;
      const remainingInstallments = product.maxInstallments - 1;
      const perInstallment = remainingInstallments > 0 ? remaining / remainingInstallments : remaining;
      setInstallmentAmount(perInstallment);
    }
  }, [initialPayment, product]);

  const handleConfirm = () => {
    if (!product) return;
    
    if (!consecutive) {
      toast({
        title: "Consecutivo requerido",
        description: "Por favor selecciona un consecutivo para tu suscripción",
        variant: "destructive",
      });
      return;
    }

    const initial = parseFloat(initialPayment) || 0;
    const minInitialPayment = product.price / product.maxInstallments;

    if (initial <= 0) {
      toast({
        title: "Pago inicial requerido",
        description: "Debes ingresar un pago inicial válido",
        variant: "destructive",
      });
      return;
    }

    if (initial < minInitialPayment) {
      toast({
        title: "Pago inicial insuficiente",
        description: `El pago inicial mínimo es ${minInitialPayment.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 })}`,
        variant: "destructive",
      });
      return;
    }

    if (initial > product.price) {
      toast({
        title: "Pago inicial excesivo",
        description: `El pago inicial no puede ser mayor al precio total del producto (${product.price.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 })})`,
        variant: "destructive",
      });
      return;
    }
    
    onConfirm?.({
      productId: product.id,
      initialPayment: initial,
      installments: product.maxInstallments,
      consecutive,
    });
    onClose();
  };

  if (!product) return null;

  const remainingAmount = product.price - (parseFloat(initialPayment) || 0);
  const remainingInstallments = product.maxInstallments - 1;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-subscription">
        <DialogHeader>
          <DialogTitle>Suscribirse a {product.name}</DialogTitle>
          <DialogDescription>
            Código: {product.code} | Total: ${product.price.toLocaleString('es-CO')} COP
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <ConsecutiveSelector
            value={consecutive}
            onChange={setConsecutive}
            serviceId={product.id}
          />

          <div className="space-y-2">
            <Label htmlFor="initialPayment">
              Pago Inicial (Obligatorio)
            </Label>
            <Input
              id="initialPayment"
              type="number"
              placeholder="0"
              min={product.price / product.maxInstallments}
              max={product.price}
              value={initialPayment}
              onChange={(e) => setInitialPayment(e.target.value)}
              data-testid="input-initial-payment"
              required
            />
            <p className="text-xs text-muted-foreground">
              Valor recomendado: {(product.price / product.maxInstallments).toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 })} (Total / {product.maxInstallments} cuotas). El pago inicial funciona como la primera cuota.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Plan de Pago</Label>
            <div className="rounded-lg border bg-muted/50 p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold" data-testid="text-installments-display">
                    {product.maxInstallments} cuotas
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Frecuencia: {frequencyLabels[product.paymentFrequency] || product.paymentFrequency}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Configurado por</p>
                  <p className="text-xs font-medium">Administrador</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                {remainingInstallments > 0 ? 'Pago inicial (1ª cuota):' : 'Pago total (pago único):'}
              </span>
              <span className="font-medium" data-testid="text-initial-display">
                ${(parseFloat(initialPayment) || 0).toLocaleString('es-CO')} COP
              </span>
            </div>
            {remainingInstallments > 0 && (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Saldo restante:</span>
                  <span className="font-medium" data-testid="text-remaining-display">
                    ${remainingAmount.toLocaleString('es-CO')} COP
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Cuotas restantes:</span>
                  <span className="font-medium" data-testid="text-remaining-installments">
                    {remainingInstallments} cuotas
                  </span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Valor por cuota restante:</span>
                  <span className="font-bold text-lg" data-testid="text-installment-amount">
                    ${installmentAmount.toLocaleString('es-CO', { maximumFractionDigits: 0 })} COP
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-subscription">
            Cancelar
          </Button>
          <Button onClick={handleConfirm} data-testid="button-confirm-subscription">
            Pagar ahora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
