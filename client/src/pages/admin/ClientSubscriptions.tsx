import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { User, Subscription, Service } from "@shared/schema";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Loader2, 
  DollarSign, 
  History, 
  Edit, 
  Bell, 
  UserX,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PaymentHistoryModal } from "@/components/PaymentHistoryModal";
import { Separator } from "@/components/ui/separator";

interface ClientWithStats extends User {
  statistics: {
    activeSubscriptions: number;
    completedSubscriptions: number;
    cancelledSubscriptions: number;
    totalSubscriptions: number;
    totalPendingBalance: string;
    totalPaid: string;
  };
}

export default function ClientSubscriptions() {
  const [, params] = useRoute("/admin/clients/:id/subscriptions");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const userId = params?.id;

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const [editingClient, setEditingClient] = useState<User | null>(null);
  const [paymentData, setPaymentData] = useState({
    amount: "",
    paymentMethod: "transferencia",
    paymentDate: "",
    transactionId: "",
    notes: "",
  });

  const { data: client, isLoading: clientLoading } = useQuery<ClientWithStats>({
    queryKey: [`/api/admin/clients/${userId}`],
    enabled: !!userId,
  });

  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: [`/api/admin/subscriptions/user/${userId}`],
    enabled: !!userId,
  });

  const { data: services = [] } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const sendReminderMutation = useMutation({
    mutationFn: async (clientId: string) => {
      const res = await apiRequest("POST", `/api/admin/clients/${clientId}/send-reminder`);
      return await res.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Recordatorio enviado",
        description: data.message || "Se han enviado los recordatorios de pago",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error al enviar recordatorio",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<User> }) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${data.id}`, data.updates);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/admin/clients/${userId}`] });
      toast({
        title: "Cliente actualizado",
        description: "La información del cliente se ha actualizado correctamente",
      });
      setEditDialogOpen(false);
      setEditingClient(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error al actualizar cliente",
        description: error.message,
        variant: "destructive",
      });
    },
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
      const res = await apiRequest("POST", "/api/admin/payments/manual", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/admin/subscriptions/user/${userId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/clients/${userId}`] });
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

  const handleOpenEditDialog = () => {
    if (client) {
      setEditingClient({ ...client });
      setEditDialogOpen(true);
    }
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

  const handleUpdateClient = () => {
    if (!editingClient) return;
    const { id, password, createdAt, ...updates } = editingClient;
    updateClientMutation.mutate({ id: editingClient.id, updates });
  };

  const handleSendReminder = () => {
    if (userId) {
      sendReminderMutation.mutate(userId);
    }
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

  const getUserStatusColor = (status: string) => {
    switch (status) {
      case "activo":
        return "default";
      case "bloqueado":
        return "destructive";
      case "inactivo":
        return "secondary";
      default:
        return "secondary";
    }
  };

  const getUserStatusLabel = (status: string) => {
    switch (status) {
      case "activo":
        return "Activo";
      case "bloqueado":
        return "Bloqueado";
      case "inactivo":
        return "Inactivo";
      default:
        return status;
    }
  };

  const activeSubscriptions = subscriptions.filter(sub => sub.status === "active");
  const completedSubscriptions = subscriptions.filter(sub => sub.status === "completed");
  const cancelledSubscriptions = subscriptions.filter(sub => sub.status === "cancelled");
  const pendingSubscriptions = subscriptions.filter(sub => sub.status === "pending");

  const renderSubscriptionCard = (subscription: Subscription) => {
    const service = getServiceById(subscription.serviceId);
    const progress = (parseFloat(subscription.paidAmount) / parseFloat(subscription.totalAmount)) * 100;
    const installmentProgress = (subscription.paidInstallments / subscription.totalInstallments) * 100;
    const remaining = parseFloat(subscription.totalAmount) - parseFloat(subscription.paidAmount);
    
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
              <p className="text-sm text-green-600 dark:text-green-400">
                Pagado: ${parseFloat(subscription.paidAmount).toLocaleString()}
              </p>
              {remaining > 0 && (
                <p className="text-sm text-orange-600 dark:text-orange-400">
                  Pendiente: ${remaining.toLocaleString()}
                </p>
              )}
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

          {subscription.status !== "active" && (
            <div className="flex justify-end pt-2 border-t">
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
          )}
        </div>
      </Card>
    );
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
      </div>

      {/* Client Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-2xl">{client.fullName}</CardTitle>
                <Badge variant={getUserStatusColor(client.status || "activo")}>
                  {getUserStatusLabel(client.status || "activo")}
                </Badge>
              </div>
              <CardDescription className="mt-1">
                {client.documentType} {client.documentNumber} • {client.email}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleOpenEditDialog}
                data-testid="button-edit-client"
              >
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleSendReminder}
                disabled={sendReminderMutation.isPending || activeSubscriptions.length === 0}
                data-testid="button-send-reminder"
              >
                {sendReminderMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Bell className="h-4 w-4 mr-2" />
                )}
                Enviar Recordatorio
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Teléfono</p>
              <p className="font-medium">{client.phone}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Email Verificado</p>
              <p className="font-medium">{client.emailVerified ? "Sí" : "No"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Consentimiento WhatsApp</p>
              <p className="font-medium">{client.whatsappConsent ? "Sí" : "No"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Consentimiento Email</p>
              <p className="font-medium">{client.emailConsent ? "Sí" : "No"}</p>
            </div>
          </div>

          <Separator className="my-4" />

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4" />
                <span>Suscripciones Activas</span>
              </div>
              <p className="text-2xl font-bold">{client.statistics.activeSubscriptions}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Completadas</span>
              </div>
              <p className="text-2xl font-bold">{client.statistics.completedSubscriptions}</p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <XCircle className="h-4 w-4" />
                <span>Canceladas</span>
              </div>
              <p className="text-2xl font-bold">{client.statistics.cancelledSubscriptions}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Saldo Pendiente</p>
              <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                ${parseFloat(client.statistics.totalPendingBalance).toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Pagado</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                ${parseFloat(client.statistics.totalPaid).toLocaleString()}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Suscripciones</p>
              <p className="text-2xl font-bold">{client.statistics.totalSubscriptions}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscriptions Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Suscripciones</CardTitle>
          <CardDescription>
            Historial completo de suscripciones del cliente
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="active" data-testid="tab-active">
                Activas ({activeSubscriptions.length})
              </TabsTrigger>
              <TabsTrigger value="pending" data-testid="tab-pending">
                Pendientes ({pendingSubscriptions.length})
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="tab-completed">
                Completadas ({completedSubscriptions.length})
              </TabsTrigger>
              <TabsTrigger value="cancelled" data-testid="tab-cancelled">
                Canceladas ({cancelledSubscriptions.length})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="active" className="space-y-4 mt-4">
              {activeSubscriptions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No hay suscripciones activas
                </div>
              ) : (
                activeSubscriptions.map(renderSubscriptionCard)
              )}
            </TabsContent>
            <TabsContent value="pending" className="space-y-4 mt-4">
              {pendingSubscriptions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No hay suscripciones pendientes
                </div>
              ) : (
                pendingSubscriptions.map(renderSubscriptionCard)
              )}
            </TabsContent>
            <TabsContent value="completed" className="space-y-4 mt-4">
              {completedSubscriptions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No hay suscripciones completadas
                </div>
              ) : (
                completedSubscriptions.map(renderSubscriptionCard)
              )}
            </TabsContent>
            <TabsContent value="cancelled" className="space-y-4 mt-4">
              {cancelledSubscriptions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No hay suscripciones canceladas
                </div>
              ) : (
                cancelledSubscriptions.map(renderSubscriptionCard)
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Edit Client Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
            <DialogDescription>
              Modifica la información del cliente
            </DialogDescription>
          </DialogHeader>
          {editingClient && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Información Personal</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-fullName">Nombre Completo *</Label>
                    <Input
                      id="edit-fullName"
                      value={editingClient.fullName}
                      onChange={(e) => setEditingClient({ ...editingClient, fullName: e.target.value })}
                      data-testid="input-edit-fullname"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-email">Email *</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={editingClient.email}
                      onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                      data-testid="input-edit-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-documentType">Tipo de Documento *</Label>
                    <Select
                      value={editingClient.documentType}
                      onValueChange={(value) => setEditingClient({ ...editingClient, documentType: value })}
                    >
                      <SelectTrigger data-testid="select-edit-document-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CC">Cédula de Ciudadanía (CC)</SelectItem>
                        <SelectItem value="CE">Cédula de Extranjería (CE)</SelectItem>
                        <SelectItem value="NIT">NIT</SelectItem>
                        <SelectItem value="PA">Pasaporte (PA)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-documentNumber">Número de Documento *</Label>
                    <Input
                      id="edit-documentNumber"
                      value={editingClient.documentNumber}
                      onChange={(e) => setEditingClient({ ...editingClient, documentNumber: e.target.value })}
                      data-testid="input-edit-document-number"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="edit-phone">Teléfono *</Label>
                    <Input
                      id="edit-phone"
                      value={editingClient.phone}
                      onChange={(e) => setEditingClient({ ...editingClient, phone: e.target.value })}
                      data-testid="input-edit-phone"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Configuración de Cuenta</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-status">Estado de la Cuenta</Label>
                    <Select
                      value={editingClient.status || "activo"}
                      onValueChange={(value) => setEditingClient({ ...editingClient, status: value as "activo" | "bloqueado" | "inactivo" })}
                    >
                      <SelectTrigger data-testid="select-edit-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="activo">Activo</SelectItem>
                        <SelectItem value="bloqueado">Bloqueado</SelectItem>
                        <SelectItem value="inactivo">Inactivo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer h-full">
                      <input
                        type="checkbox"
                        checked={editingClient.emailVerified}
                        onChange={(e) => setEditingClient({ ...editingClient, emailVerified: e.target.checked })}
                        className="h-4 w-4"
                        data-testid="checkbox-edit-email-verified"
                      />
                      <span className="text-sm font-medium">Email Verificado</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Consentimientos</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingClient.whatsappConsent}
                      onChange={(e) => setEditingClient({ ...editingClient, whatsappConsent: e.target.checked })}
                      className="h-4 w-4"
                      data-testid="checkbox-edit-whatsapp"
                    />
                    <span className="text-sm">
                      <span className="font-medium">WhatsApp</span>
                      <span className="text-muted-foreground ml-2">Recibir notificaciones por WhatsApp</span>
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingClient.emailConsent}
                      onChange={(e) => setEditingClient({ ...editingClient, emailConsent: e.target.checked })}
                      className="h-4 w-4"
                      data-testid="checkbox-edit-email-consent"
                    />
                    <span className="text-sm">
                      <span className="font-medium">Email</span>
                      <span className="text-muted-foreground ml-2">Recibir notificaciones por Email</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              data-testid="button-cancel-edit"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUpdateClient}
              disabled={updateClientMutation.isPending}
              data-testid="button-save-client"
            >
              {updateClientMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
