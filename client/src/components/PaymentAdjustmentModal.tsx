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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

interface PaymentAdjustmentModalProps {
  open: boolean;
  onClose: () => void;
  subscription: {
    id: string;
    totalAmount: string | number;
    paidAmount: string | number;
    totalInstallments: number;
    paidInstallments: number;
  } | null;
  serviceName?: string;
  onConfirm?: (data: {
    subscriptionId: string;
    paymentAmount: number;
  }) => void;
}

export function PaymentAdjustmentModal({ 
  open, 
  onClose, 
  subscription, 
  serviceName,
  onConfirm 
}: PaymentAdjustmentModalProps) {
  const [paymentAmount, setPaymentAmount] = useState("");

  useEffect(() => {
    if (subscription && open) {
      const totalAmount = typeof subscription.totalAmount === 'string' ? parseFloat(subscription.totalAmount) : subscription.totalAmount;
      const paidAmount = typeof subscription.paidAmount === 'string' ? parseFloat(subscription.paidAmount) : subscription.paidAmount;
      const remainingAmount = totalAmount - paidAmount;
      const remainingInstallments = subscription.totalInstallments - subscription.paidInstallments;
      
      if (remainingInstallments > 0) {
        const defaultPayment = remainingAmount / remainingInstallments;
        setPaymentAmount(defaultPayment.toString());
      } else {
        setPaymentAmount(remainingAmount.toString());
      }
    }
  }, [subscription, open]);

  const handleConfirm = () => {
    if (!subscription) return;
    
    const amount = parseFloat(paymentAmount) || 0;
    onConfirm?.({
      subscriptionId: subscription.id,
      paymentAmount: amount,
    });
    onClose();
  };

  if (!subscription) return null;

  const totalAmount = typeof subscription.totalAmount === 'string' ? parseFloat(subscription.totalAmount) : subscription.totalAmount;
  const paidAmount = typeof subscription.paidAmount === 'string' ? parseFloat(subscription.paidAmount) : subscription.paidAmount;
  const remainingAmount = totalAmount - paidAmount;
  const remainingInstallments = subscription.totalInstallments - subscription.paidInstallments;
  const suggestedPayment = remainingInstallments > 0 ? remainingAmount / remainingInstallments : remainingAmount;
  const enteredAmount = parseFloat(paymentAmount) || 0;
  const isOverpayment = enteredAmount > remainingAmount;
  const isUnderpayment = remainingInstallments > 0 && enteredAmount < suggestedPayment && enteredAmount > 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="dialog-payment-adjustment">
        <DialogHeader>
          <DialogTitle>Ajustar Pago de Cuota</DialogTitle>
          <DialogDescription>
            {serviceName || "Suscripción"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg bg-muted p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Saldo pendiente:</span>
              <span className="font-semibold">{formatCurrency(remainingAmount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cuotas restantes:</span>
              <span className="font-semibold">{remainingInstallments}</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2">
              <span className="text-muted-foreground">Valor sugerido por cuota:</span>
              <span className="font-bold">{formatCurrency(suggestedPayment)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentAmount">
              Valor a Pagar
            </Label>
            <Input
              id="paymentAmount"
              type="number"
              placeholder="0"
              min="0"
              max={remainingAmount}
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              data-testid="input-payment-amount"
            />
            <p className="text-xs text-muted-foreground">
              Puede ajustar el monto de este pago
            </p>
          </div>

          {isOverpayment && (
            <Alert variant="destructive">
              <Info className="h-4 w-4" />
              <AlertDescription>
                El monto ingresado supera el saldo pendiente de {formatCurrency(remainingAmount)}
              </AlertDescription>
            </Alert>
          )}

          {isUnderpayment && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                Está pagando menos del valor sugerido. Las cuotas restantes se ajustarán automáticamente.
              </AlertDescription>
            </Alert>
          )}

          {enteredAmount === remainingAmount && (
            <Alert className="border-chart-2 bg-chart-2/10">
              <Info className="h-4 w-4 text-chart-2" />
              <AlertDescription className="text-chart-2">
                ¡Excelente! Está pagando el total pendiente. Su suscripción quedará completamente paga.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-payment">
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={enteredAmount <= 0 || isOverpayment}
            data-testid="button-confirm-payment"
          >
            Confirmar Pago de {formatCurrency(enteredAmount)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
