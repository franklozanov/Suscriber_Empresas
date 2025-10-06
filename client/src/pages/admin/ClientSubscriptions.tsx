import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { queryClient } from "@/lib/queryClient";
import { User, Subscription, Service, Payment } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, DollarSign, History } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PaymentHistoryModal } from "@/components/PaymentHistoryModal";

export default function ClientSubscriptions() {
  const [, params] = useRoute("/admin/clients/:id/subscriptions");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const userId = params?.id;

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [paymentData, setPaymentData] = useState({
    amount: "",
    paymentMethod: "transferencia",
    paymentDate: "",
    transactionId: "",
    notes: "",
  });

  const { data: client, isLoading: clientLoading } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: [`/api/admin/subscriptions/user/${userId}`],
    enabled: !!userId,
  });

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const processManualPaymentMutation = useMutation({
    mutationFn: async (data: {
      subscriptionId: string;
      amount: string;
      paymentMethod: string;
      paymentDate?: string;
      transactionId?: string;
      notes?: string;
    }) => {
      const response = await fetch("/api/admin/payments/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Error al procesar pago");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/admin/subscriptions/user/${userId}`] });
      toast({
        title: "Pago registrado",
        description: "El pago manual se ha registrado correctamente",
      });
      setPaymentDialogOpen(false);
      setSelectedSubscription(null);
      setPaymentData({
        amount: "",
        paymentMethod: "transferencia",
        paymentDate: "",
        transactionId: "",
        notes: "",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error al registrar pago",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleOpenPaymentDialog = (subscription: Subscription) => {
    const remaining = parseFloat(subscription.totalAmount) - parseFloat(subscription.paidAmount);
    setSelectedSubscription(subscription);
    setPaymentData({
      amount: remaining.toString(),
      paymentMethod: "transferencia",
      paymentDate: new Date().toISOString().split('T')[0],
      transactionId: "",
      notes: "",
    });
    setPaymentDialogOpen(true);
  };

  const handleOpenHistoryDialog = (subscription: Subscription) => {
    setSelectedSubscription(subscription);
    setHistoryDialogOpen(true);
  };

  const handleProcessManualPayment = () => {
    if (!selectedSubscription) return;

    processManualPaymentMutation.mutate({
      subscriptionId: selectedSubscription.id,
      amount: paymentData.amount,
      paymentMethod: paymentData.paymentMethod,
      paymentDate: paymentData.paymentDate || undefined,
      transactionId: paymentData.transactionId || undefined,
      notes: paymentData.notes || undefined,
    });
  };

  const getServiceById = (serviceId: string) => {
    return services.find(s => s.id === serviceId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "pending":
        return "secondary";
      case "completed":
        return "outline";
      case "cancelled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Activa";
      case "pending":
        return "Pendiente";
      case "completed":
        return "Completada";
      case "cancelled":
        return "Cancelada";
      default:
        return status;
    }
  };

  if (clientLoading || subscriptionsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-destructive">Cliente no encontrado</h1>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/admin/clients")}
          data-testid="button-back-to-clients"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Suscripciones de {client.fullName}</h1>
          <p className="text-sm text-muted-foreground">
            {client.documentType} {client.documentNumber} • {client.email}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Suscripciones Activas</CardTitle>
          <CardDescription>
            {subscriptions.length} suscripción{subscriptions.length !== 1 ? "es" : ""} encontrada{subscriptions.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {subscriptions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Este cliente no tiene suscripciones
            </div>
          ) : (
            <div className="space-y-4">
              {subscriptions.map((subscription) => {
                const service = getServiceById(subscription.serviceId);
                const progress = (parseFloat(subscription.paidAmount) / parseFloat(subscription.totalAmount)) * 100;
                const installmentProgress = (subscription.paidInstallments / subscription.totalInstallments) * 100;
                
                return (
                  <Card key={subscription.id} className="p-4" data-testid={`card-subscription-${subscription.id}`}>
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-semibold">
                              {service?.name || "Servicio no encontrado"}
                            </h3>
                            <Badge variant={getStatusColor(subscription.status)}>
                              {getStatusLabel(subscription.status)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Código: {subscription.subscriptionCode} • Consecutivo: {subscription.consecutive}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Frecuencia: {subscription.frequency}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold">
                            ${parseFloat(subscription.totalAmount).toLocaleString()}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Pagado: ${parseFloat(subscription.paidAmount).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Progreso de Pago</span>
                          <span className="font-medium">{progress.toFixed(0)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Cuotas Pagadas</span>
                          <span className="font-medium">
                            {subscription.paidInstallments} de {subscription.totalInstallments}
                          </span>
                        </div>
                        <Progress value={installmentProgress} className="h-2" />
                      </div>

                      {subscription.status === "active" && (
                        <div className="flex items-center justify-between pt-2 border-t">
                          <span className="text-sm text-muted-foreground">
                            Próximo pago: {new Date(subscription.nextPaymentDate).toLocaleDateString()}
                          </span>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleOpenPaymentDialog(subscription)}
                              data-testid={`button-register-payment-${subscription.id}`}
                            >
                              <DollarSign className="h-4 w-4 mr-1" />
                              Registrar Pago
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleOpenHistoryDialog(subscription)}
                              data-testid={`button-view-payments-${subscription.id}`}
                            >
                              <History className="h-4 w-4 mr-1" />
                              Ver Pagos
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manual Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Pago Manual</DialogTitle>
            <DialogDescription>
              Registra un pago recibido por transferencia, efectivo u otro método
            </DialogDescription>
          </DialogHeader>
          {selectedSubscription && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Suscripción</Label>
                <p className="text-sm text-muted-foreground">
                  {getServiceById(selectedSubscription.serviceId)?.name} - {selectedSubscription.subscriptionCode}
                </p>
                <p className="text-sm text-muted-foreground">
                  Saldo pendiente: ${(parseFloat(selectedSubscription.totalAmount) - parseFloat(selectedSubscription.paidAmount)).toLocaleString()}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Monto *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                  data-testid="input-payment-amount"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Método de Pago *</Label>
                <Select
                  value={paymentData.paymentMethod}
                  onValueChange={(value) => setPaymentData({ ...paymentData, paymentMethod: value })}
                >
                  <SelectTrigger data-testid="select-payment-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="transferencia">Transferencia</SelectItem>
                    <SelectItem value="efectivo">Efectivo</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="consignacion">Consignación</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="paymentDate">Fecha de Pago</Label>
                <Input
                  id="paymentDate"
                  type="date"
                  value={paymentData.paymentDate}
                  onChange={(e) => setPaymentData({ ...paymentData, paymentDate: e.target.value })}
                  data-testid="input-payment-date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transactionId">ID de Transacción (opcional)</Label>
                <Input
                  id="transactionId"
                  value={paymentData.transactionId}
                  onChange={(e) => setPaymentData({ ...paymentData, transactionId: e.target.value })}
                  placeholder="Ej: REF123456"
                  data-testid="input-transaction-id"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notas (opcional)</Label>
                <Textarea
                  id="notes"
                  value={paymentData.notes}
                  onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                  placeholder="Agregar observaciones sobre este pago..."
                  rows={3}
                  data-testid="input-payment-notes"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
              data-testid="button-cancel-payment"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleProcessManualPayment}
              disabled={processManualPaymentMutation.isPending || !paymentData.amount}
              data-testid="button-confirm-payment"
            >
              {processManualPaymentMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Procesando...
                </>
              ) : (
                "Registrar Pago"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment History Modal */}
      {selectedSubscription && (
        <PaymentHistoryModal
          open={historyDialogOpen}
          onClose={() => {
            setHistoryDialogOpen(false);
            setSelectedSubscription(null);
          }}
          subscriptionId={selectedSubscription.id}
          serviceName={getServiceById(selectedSubscription.serviceId)?.name || "Servicio"}
        />
      )}
    </div>
  );
}
