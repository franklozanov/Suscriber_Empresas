import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation } from "wouter";
import { SubscriptionCard } from "@/components/SubscriptionCard";
import { InvoiceCard } from "@/components/InvoiceCard";
import { PaymentMethodCard } from "@/components/PaymentMethodCard";
import { StatsCard } from "@/components/StatsCard";
import { CreditCard, FileText, TrendingUp, Package } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Subscription, Payment, PaymentMethod, Service } from "@shared/schema";

interface SubscriptionWithService extends Subscription {
  service?: Service;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();

  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<SubscriptionWithService[]>({
    queryKey: ["/api/subscriptions/my-subscriptions"],
  });

  const { data: paymentMethods = [], isLoading: paymentMethodsLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const activeSubscription = subscriptions.find(sub => sub.status === 'active');
  const defaultPaymentMethod = paymentMethods.find(pm => pm.isDefault) || paymentMethods[0];
  
  const getExpiryParts = (expiry: string | null) => {
    if (!expiry) return { month: '12', year: '25' };
    const [month, year] = expiry.split('/');
    return { month: month || '12', year: year || '25' };
  };

  const { data: allPayments = [], isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments/my-payments"],
  });

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(numAmount);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const totalMonthlySpending = subscriptions
    .filter(sub => sub.status === 'active')
    .reduce((acc, sub) => {
      const amount = typeof sub.totalAmount === 'string' ? parseFloat(sub.totalAmount) : sub.totalAmount;
      return acc + amount;
    }, 0);

  const sortedPayments = [...allPayments].sort((a, b) => {
    return new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime();
  });
  
  const completedPaymentsCount = allPayments.filter(p => p.status === 'completed').length;
  const recentPayments = sortedPayments.slice(0, 5);

  const handleManageSubscription = (subscriptionId: string) => {
    setLocation(`/subscription/${subscriptionId}`);
  };

  const handleCancelSubscription = (subscriptionId: string) => {
    console.log("Cancel subscription", subscriptionId);
  };

  const handleEditPaymentMethod = (paymentMethodId: string) => {
    console.log("Edit payment method", paymentMethodId);
  };

  const handleDeletePaymentMethod = (paymentMethodId: string) => {
    console.log("Delete payment method", paymentMethodId);
  };

  const handleDownloadInvoice = (paymentId: string) => {
    console.log("Download invoice", paymentId);
  };

  if (subscriptionsLoading || paymentMethodsLoading || paymentsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Mi Suscripción</h1>
          <p className="text-muted-foreground">
            Gestiona tu suscripción, métodos de pago y facturas
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Gasto Mensual"
            value={formatCurrency(totalMonthlySpending)}
            icon={TrendingUp}
          />
          <StatsCard
            title="Pagos Completados"
            value={completedPaymentsCount.toString()}
            icon={FileText}
          />
          <StatsCard
            title="Métodos de Pago"
            value={paymentMethods.length.toString()}
            icon={CreditCard}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div>
            <h2 className="text-xl font-semibold mb-4">Suscripción Actual</h2>
            {activeSubscription ? (
              <SubscriptionCard
                id={activeSubscription.id}
                planName={activeSubscription.service?.name || "Servicio"}
                price={formatCurrency(activeSubscription.totalAmount)}
                status={activeSubscription.status as "active" | "past_due" | "canceled" | "trialing"}
                currentPeriodEnd={formatDate(activeSubscription.nextPaymentDate)}
                paymentMethod={defaultPaymentMethod ? `${defaultPaymentMethod.type} •••• ${defaultPaymentMethod.lastFour}` : undefined}
                onManage={() => handleManageSubscription(activeSubscription.id)}
                onCancel={() => handleCancelSubscription(activeSubscription.id)}
              />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No tienes suscripciones activas</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Explora nuestros servicios disponibles
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Método de Pago</h2>
            {defaultPaymentMethod ? (
              (() => {
                const { month, year } = getExpiryParts(defaultPaymentMethod.expiry);
                return (
                  <PaymentMethodCard
                    last4={defaultPaymentMethod.lastFour || '0000'}
                    brand={defaultPaymentMethod.type}
                    expiryMonth={month}
                    expiryYear={year}
                    onEdit={() => handleEditPaymentMethod(defaultPaymentMethod.id)}
                    onDelete={() => handleDeletePaymentMethod(defaultPaymentMethod.id)}
                  />
                );
              })()
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                  <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No tienes métodos de pago</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Agrega un método de pago para realizar compras
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Pagos Recientes</h2>
          {recentPayments.length > 0 ? (
            <div className="space-y-2">
              {recentPayments.map((payment) => (
                <InvoiceCard
                  key={payment.id}
                  id={payment.id}
                  invoiceNumber={payment.transactionId || payment.id.slice(0, 8).toUpperCase()}
                  amount={formatCurrency(payment.amount)}
                  status={payment.status === 'completed' ? 'paid' : payment.status === 'failed' ? 'failed' : 'void'}
                  issuedDate={formatDate(payment.paymentDate)}
                  hasPdf={false}
                  onDownload={() => handleDownloadInvoice(payment.id)}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-8 text-center">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No hay pagos recientes</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
