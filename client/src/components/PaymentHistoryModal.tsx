import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CreditCard } from "lucide-react";
import type { Payment } from "@shared/schema";

interface PaymentHistoryModalProps {
  open: boolean;
  onClose: () => void;
  subscriptionId: string;
  serviceName: string;
}

export function PaymentHistoryModal({
  open,
  onClose,
  subscriptionId,
  serviceName,
}: PaymentHistoryModalProps) {
  const { data: payments = [], isLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments/subscription", subscriptionId],
    queryFn: async () => {
      const res = await fetch(`/api/payments/subscription/${subscriptionId}`);
      if (!res.ok) {
        throw new Error("Failed to fetch payment history");
      }
      return res.json();
    },
    enabled: open && !!subscriptionId,
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="modal-payment-history">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Historial de Pagos
          </DialogTitle>
          <DialogDescription>
            Pagos realizados para {serviceName}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center p-8" data-testid="loading-payment-history">
            <p className="text-muted-foreground">Cargando historial...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8" data-testid="empty-payment-history">
            <CreditCard className="h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No hay pagos registrados aún</p>
          </div>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead>ID Transacción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id} data-testid={`payment-row-${payment.id}`}>
                    <TableCell className="font-medium">
                      {formatDate(payment.paymentDate)}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {formatCurrency(parseFloat(payment.amount))}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={payment.status === "completed" ? "default" : "secondary"}
                        className={payment.status === "completed" ? "bg-chart-2" : ""}
                        data-testid={`payment-status-${payment.id}`}
                      >
                        {payment.status === "completed" ? "Completado" : payment.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {payment.paymentMethod || "N/A"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {payment.transactionId || "N/A"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {payments.length > 0 && (
          <div className="mt-4 text-sm text-muted-foreground">
            Total de pagos: {payments.length} | Total pagado:{" "}
            {formatCurrency(
              payments.reduce((sum, p) => sum + parseFloat(p.amount), 0)
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
