import { useState } from "react";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Calendar, CreditCard, CheckCircle2, Clock, Package, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PaymentAdjustmentModal } from "@/components/PaymentAdjustmentModal";

// Mock data - replace with actual data from API
const mockServices = {
  "1": {
    id: "1",
    code: "SRV001",
    name: "Servicio Premium",
    description: "Acceso completo a todas las funcionalidades premium con soporte prioritario",
    startDate: "2024-01-15",
    endDate: "2024-12-31",
    includes: [
      "Acceso a todas las funcionalidades premium",
      "Soporte prioritario 24/7",
      "Almacenamiento ilimitado",
      "Reportes avanzados y analytics",
      "API de integración",
      "Capacitación personalizada",
    ],
  },
  "2": {
    id: "2",
    code: "SRV002",
    name: "Servicio Básico",
    description: "Plan básico con funcionalidades esenciales para comenzar",
    startDate: "2024-02-01",
    endDate: "2024-11-30",
    includes: [
      "Acceso a funcionalidades básicas",
      "Soporte por email",
      "5 GB de almacenamiento",
      "Reportes básicos",
    ],
  },
  "3": {
    id: "3",
    code: "SRV003",
    name: "Servicio Empresarial",
    description: "Solución completa para empresas con múltiples usuarios y funciones avanzadas",
    startDate: "2024-01-01",
    endDate: "2025-01-01",
    includes: [
      "Todo lo incluido en Premium",
      "Usuarios ilimitados",
      "Gestión de equipos",
      "SSO y autenticación avanzada",
      "SLA garantizado 99.9%",
      "Gestor de cuenta dedicado",
    ],
  },
  "4": {
    id: "4",
    code: "SRV004",
    name: "Consultoría Especializada",
    description: "Asesoría personalizada con expertos en el área",
    startDate: "2024-03-01",
    endDate: "2024-09-01",
    includes: [
      "10 horas de consultoría mensual",
      "Asesoría personalizada",
      "Documentación especializada",
      "Seguimiento y reportes",
    ],
  },
};

// Mock subscriptions - replace with actual data from API
const mockSubscriptions = {
  "1": [
    {
      id: "sub-1",
      subscriptionCode: "SR0001",
      serviceCode: "SRV001",
      serviceName: "Servicio Premium",
      totalAmount: 150000,
      paidAmount: 130000,
      totalInstallments: 12,
      paidInstallments: 10,
      nextPaymentDate: "2024-10-15",
      frequency: "Mensual",
      status: "active",
    },
    {
      id: "sub-2",
      subscriptionCode: "SR0002",
      serviceCode: "SRV001",
      serviceName: "Servicio Premium",
      totalAmount: 180000,
      paidAmount: 90000,
      totalInstallments: 12,
      paidInstallments: 6,
      nextPaymentDate: "2024-10-20",
      frequency: "Mensual",
      status: "active",
    },
  ],
  "2": [
    {
      id: "sub-3",
      subscriptionCode: "SR0003",
      serviceCode: "SRV002",
      serviceName: "Servicio Básico",
      totalAmount: 80000,
      paidAmount: 60000,
      totalInstallments: 8,
      paidInstallments: 6,
      nextPaymentDate: "2024-10-18",
      frequency: "Quincenal",
      status: "active",
    },
  ],
};

export default function ServiceDetail() {
  const [, params] = useRoute("/service/:id");
  const serviceId = params?.id || "1";
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<typeof mockSubscriptions["1"][0] | null>(null);
  
  const service = mockServices[serviceId as keyof typeof mockServices];
  const subscriptions = mockSubscriptions[serviceId as keyof typeof mockSubscriptions] || [];

  const handlePayInstallment = (subscription: typeof mockSubscriptions["1"][0]) => {
    setSelectedSubscription(subscription);
    setPaymentModalOpen(true);
  };

  const handlePayFull = (subscription: typeof mockSubscriptions["1"][0]) => {
    console.log("Pay full amount for subscription:", subscription.id);
    // Aquí se procesaría el pago completo
  };

  const handleConfirmPayment = (data: { subscriptionId: string; paymentAmount: number }) => {
    console.log("Payment confirmed:", data);
    // Aquí se procesaría el pago ajustado
  };

  if (!service) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Servicio no encontrado</h2>
          <Link href="/products">
            <a>
              <Button variant="outline">Volver a Servicios</Button>
            </a>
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
                    {new Date(service.startDate).toLocaleDateString('es-CO', {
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
                    {new Date(service.endDate).toLocaleDateString('es-CO', {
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
            const progressPercentage = (subscription.paidAmount / subscription.totalAmount) * 100;
            const remainingAmount = subscription.totalAmount - subscription.paidAmount;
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
                        {formatCurrency(subscription.paidAmount)} / {formatCurrency(subscription.totalAmount)}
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
                    <Button variant="outline" size="sm" data-testid={`button-view-history-${subscription.id}`}>
                      Ver Historial
                    </Button>
                    <Button variant="outline" size="sm" data-testid={`button-pause-${subscription.id}`}>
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
        onConfirm={handleConfirmPayment}
      />
    </div>
  );
}
