import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Calendar, CreditCard, CheckCircle2, Clock, Package, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PaymentAdjustmentModal } from "@/components/PaymentAdjustmentModal";
import { PaymentHistoryModal } from "@/components/PaymentHistoryModal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Service, Subscription, ProcessPayment } from "@shared/schema";

const TEMP_USER_ID = "temp-user-1";

export default function ServiceDetail() {
  const [, params] = useRoute("/service/:id");
  const serviceId = params?.id || "";
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null);
  const { toast } = useToast();

  // Fetch service details
  const { data: service, isLoading: serviceLoading, error: serviceError } = useQuery<Service>({
    queryKey: ["/api/services", serviceId],
    queryFn: async () => {
      const res = await fetch(`/api/services/${serviceId}`);
      if (!res.ok) {
        throw new Error(`Service not found: ${res.status}`);
      }
      return res.json();
    },
    enabled: !!serviceId,
  });

  // Fetch user subscriptions for this service
  const { data: allSubscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions/user", TEMP_USER_ID],
    queryFn: async () => {
      const res = await fetch(`/api/subscriptions/user/${TEMP_USER_ID}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch subscriptions: ${res.status}`);
      }
      return res.json();
    },
  });

  // Filter subscriptions for current service
  const subscriptions = allSubscriptions.filter(sub => sub.serviceId === serviceId);

  // Process payment mutation
  const processPaymentMutation = useMutation({
    mutationFn: async (paymentData: ProcessPayment) => {
      await apiRequest("POST", "/api/payments", paymentData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/user", TEMP_USER_ID] });
      toast({
        title: "Pago procesado",
        description: "El pago se ha registrado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error al procesar pago",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePayInstallment = (subscription: Subscription) => {
    setSelectedSubscription(subscription);
    setPaymentModalOpen(true);
  };

  const handlePayFull = (subscription: Subscription) => {
    const remainingAmount = parseFloat(subscription.totalAmount) - parseFloat(subscription.paidAmount);
    processPaymentMutation.mutate({
      subscriptionId: subscription.id,
      amount: remainingAmount.toString(),
    });
  };

  const handleConfirmPayment = (data: { subscriptionId: string; paymentAmount: number }) => {
    processPaymentMutation.mutate({
      subscriptionId: data.subscriptionId,
      amount: data.paymentAmount.toString(),
    });
  };

  const handleViewHistory = (subscription: Subscription) => {
    setSelectedSubscription(subscription);
    setHistoryModalOpen(true);
  };

  const handlePauseSubscription = (subscription: Subscription) => {
    toast({
      title: "Pausar suscripción",
      description: "Esta funcionalidad estará disponible próximamente",
    });
  };

  if (serviceLoading || subscriptionsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  if (serviceError || !service) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Servicio no encontrado</h2>
          <p className="text-muted-foreground mb-4">
            {serviceError ? serviceError.message : "El servicio solicitado no existe"}
          </p>
          <Link href="/products">
            <Button variant="outline">Volver a Servicios</Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Link href="/products">
            <Button variant="ghost" className="gap-2 mb-4" data-testid="button-back-to-services">
              <ArrowLeft className="h-4 w-4" />
              Volver a Servicios
            </Button>
          </Link>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold">{service.name}</h1>
                <Badge variant="outline" className="text-sm">
                  Código: {service.code}
                </Badge>
              </div>
              <p className="text-muted-foreground mb-4">{service.description}</p>

              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Inicio:</span>
                  <span className="font-medium" data-testid="text-start-date">
                    {new Date(service.startDate!).toLocaleDateString('es-CO', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Finalización:</span>
                  <span className="font-medium" data-testid="text-end-date">
                    {new Date(service.endDate!).toLocaleDateString('es-CO', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Incluye</CardTitle>
                <CardDescription>Elementos de este servicio</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2" data-testid="service-includes-list">
                  {service.includes.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-chart-2 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4">
            Mis Suscripciones Activas ({subscriptions.length})
          </h2>
        </div>

        <div className="space-y-6">
          {subscriptions.map((subscription, index) => {
            const paidAmount = parseFloat(subscription.paidAmount);
            const totalAmount = parseFloat(subscription.totalAmount);
            const progressPercentage = (paidAmount / totalAmount) * 100;
            const remainingAmount = totalAmount - paidAmount;
            const remainingInstallments = subscription.totalInstallments - subscription.paidInstallments;

            return (
              <Card key={subscription.id} data-testid={`subscription-card-${subscription.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {service.name}
                        {subscription.status === "active" && (
                          <Badge variant="default" className="bg-chart-2">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Activa
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">Código: {subscription.subscriptionCode}</CardDescription>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground">Frecuencia</p>
                      <p className="font-semibold text-sm">{subscription.frequency}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <CreditCard className="h-4 w-4" />
                        <span className="text-sm">Saldo</span>
                      </div>
                      <p className="text-xl font-bold" data-testid={`balance-${subscription.id}`}>
                        {formatCurrency(paidAmount)} / {formatCurrency(totalAmount)}
                      </p>
                      <Progress value={progressPercentage} className="h-2" />
                      <p className="text-xs text-muted-foreground">
                        Pendiente: {formatCurrency(remainingAmount)}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span className="text-sm">Cuotas</span>
                      </div>
                      <p className="text-xl font-bold" data-testid={`installments-${subscription.id}`}>
                        {subscription.paidInstallments} / {subscription.totalInstallments}
                      </p>
                      <Progress 
                        value={(subscription.paidInstallments / subscription.totalInstallments) * 100} 
                        className="h-2" 
                      />
                      <p className="text-xs text-muted-foreground">
                        Pendientes: {remainingInstallments} cuotas
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span className="text-sm">Período</span>
                      </div>
                      <p className="text-xs font-medium">
                        {new Date(service.startDate).toLocaleDateString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </p>
                      <p className="text-xs font-medium">
                        {new Date(service.endDate).toLocaleDateString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Check className="h-4 w-4" />
                        <span className="text-sm">Incluye</span>
                      </div>
                      <ul className="space-y-1">
                        {service.includes.slice(0, 3).map((item, idx) => (
                          <li key={idx} className="flex items-start gap-1 text-xs">
                            <Check className="h-3 w-3 text-chart-2 mt-0.5 flex-shrink-0" />
                            <span className="line-clamp-1">{item}</span>
                          </li>
                        ))}
                        {service.includes.length > 3 && (
                          <li className="text-xs text-muted-foreground pl-4">
                            +{service.includes.length - 3} más
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4 border-t flex-wrap">
                    <Button 
                      size="sm" 
                      onClick={() => handlePayInstallment(subscription)}
                      data-testid={`button-pay-installment-${subscription.id}`}
                    >
                      Pagar Cuota
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handlePayFull(subscription)}
                      data-testid={`button-pay-full-${subscription.id}`}
                    >
                      Pagar Total ({formatCurrency(remainingAmount)})
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleViewHistory(subscription)}
                      data-testid={`button-view-history-${subscription.id}`}
                    >
                      Ver Historial
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handlePauseSubscription(subscription)}
                      data-testid={`button-pause-${subscription.id}`}
                    >
                      Pausar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {subscriptions.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12">
              <Package className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg mb-2">No tienes suscripciones activas</h3>
              <p className="text-muted-foreground text-center mb-4">
                Aún no tienes suscripciones activas para este servicio
              </p>
              <Link href="/products">
                <Button>Ver Servicios Disponibles</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>

      <PaymentAdjustmentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        subscription={selectedSubscription}
        serviceName={service.name}
        onConfirm={handleConfirmPayment}
      />

      <PaymentHistoryModal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        subscriptionId={selectedSubscription?.id || ""}
        serviceName={service.name}
      />
    </div>
  );
}
