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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  const [installments, setInstallments] = useState(1);
  const [installmentAmount, setInstallmentAmount] = useState(0);

  useEffect(() => {
    if (product && initialPayment) {
      const initial = parseFloat(initialPayment) || 0;
      const remaining = product.price - initial;
      const perInstallment = remaining / installments;
      setInstallmentAmount(perInstallment);
    } else if (product) {
      setInstallmentAmount(product.price / installments);
    }
  }, [initialPayment, installments, product]);

  const handleConfirm = () => {
    if (!product) return;
    
    const initial = parseFloat(initialPayment) || 0;
    onConfirm?.({
      productId: product.id,
      initialPayment: initial,
      installments,
    });
    onClose();
  };

  if (!product) return null;

  const remainingAmount = product.price - (parseFloat(initialPayment) || 0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="dialog-subscription">
        <DialogHeader>
          <DialogTitle>Suscribirse a {product.name}</DialogTitle>
          <DialogDescription>
            Código: {product.code} | Total: ${product.price.toLocaleString('es-CO')} COP
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="initialPayment">
              Pago Inicial (Opcional)
            </Label>
            <Input
              id="initialPayment"
              type="number"
              placeholder="0"
              min="0"
              max={product.price}
              value={initialPayment}
              onChange={(e) => setInitialPayment(e.target.value)}
              data-testid="input-initial-payment"
            />
            <p className="text-xs text-muted-foreground">
              Puede pagar el monto que desee inicialmente
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="installments">Número de Cuotas</Label>
            <Select
              value={installments.toString()}
              onValueChange={(value) => setInstallments(parseInt(value))}
            >
              <SelectTrigger id="installments" data-testid="select-installments">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: product.maxInstallments }, (_, i) => i + 1).map((num) => (
                  <SelectItem key={num} value={num.toString()}>
                    {num} cuota{num > 1 ? 's' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Frecuencia de pago: {frequencyLabels[product.paymentFrequency] || product.paymentFrequency}
            </p>
          </div>

          <div className="rounded-lg bg-muted p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Pago inicial:</span>
              <span className="font-medium" data-testid="text-initial-display">
                ${(parseFloat(initialPayment) || 0).toLocaleString('es-CO')} COP
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Saldo restante:</span>
              <span className="font-medium" data-testid="text-remaining-display">
                ${remainingAmount.toLocaleString('es-CO')} COP
              </span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2">
              <span className="text-muted-foreground">Valor por cuota:</span>
              <span className="font-bold text-lg" data-testid="text-installment-amount">
                ${installmentAmount.toLocaleString('es-CO', { maximumFractionDigits: 0 })} COP
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-subscription">
            Cancelar
          </Button>
          <Button onClick={handleConfirm} data-testid="button-confirm-subscription">
            Confirmar Suscripción
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
