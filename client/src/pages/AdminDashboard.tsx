import { StatsCard } from "@/components/StatsCard";
import { Users, DollarSign, CheckCircle, AlertCircle, CreditCard, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminStats {
  totalUsers: number;
  totalClients: number;
  totalServices: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  totalPayments: number;
  pendingPaymentsAmount: string;
  pendingSubscriptionsCount: number;
  monthlyRevenue: string;
  recentActivity: Array<{
    id: string;
    subscriptionCode: string;
    userName: string;
    userEmail: string;
    serviceName: string;
    amount: string;
    paidAmount: string;
    status: string;
    createdAt: Date;
  }>;
  upcomingPayments: Array<{
    id: string;
    subscriptionCode: string;
    userName: string;
    userEmail: string;
    serviceName: string;
    nextPaymentDate: Date;
    remainingAmount: string;
  }>;
}

function formatCurrency(amount: string | number): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(numAmount)) return '$0';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numAmount);
}

export default function AdminDashboard() {
  const { data: stats, isLoading, error } = useQuery<AdminStats>({
    queryKey: ['/api/admin/stats'],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Panel de Administración</h1>
            <p className="text-muted-foreground">
              Gestiona suscripciones, usuarios y métricas del sistema
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Panel de Administración</h1>
            <p className="text-muted-foreground">
              Gestiona suscripciones, usuarios y métricas del sistema
            </p>
          </div>
          <Card className="p-8">
            <div className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-destructive mb-4" />
              <h2 className="text-xl font-semibold mb-2">Error al cargar estadísticas</h2>
              <p className="text-muted-foreground">
                No se pudieron cargar las métricas del dashboard. Por favor, intenta recargar la página.
              </p>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="text-dashboard-title">Panel de Administración</h1>
          <p className="text-muted-foreground">
            Gestiona suscripciones, usuarios y métricas del sistema
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <StatsCard
            title="Clientes Registrados"
            value={stats?.totalClients?.toString() || "0"}
            icon={Users}
            data-testid="card-total-clients"
          />
          <StatsCard
            title="Suscripciones Activas"
            value={stats?.activeSubscriptions?.toString() || "0"}
            icon={CheckCircle}
            data-testid="card-active-subscriptions"
          />
          <StatsCard
            title="Pagos Realizados"
            value={stats?.totalPayments?.toString() || "0"}
            icon={CreditCard}
            data-testid="card-total-payments"
          />
          <StatsCard
            title="Ingresos del Mes"
            value={formatCurrency(stats?.monthlyRevenue || "0")}
            icon={DollarSign}
            data-testid="card-monthly-revenue"
          />
          <StatsCard
            title="Pagos Pendientes"
            value={formatCurrency(stats?.pendingPaymentsAmount || "0")}
            icon={AlertCircle}
            data-testid="card-pending-payments"
          />
          <StatsCard
            title="Suscripciones con Saldo"
            value={stats?.pendingSubscriptionsCount?.toString() || "0"}
            icon={TrendingUp}
            data-testid="card-pending-subscriptions"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Suscripciones Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.recentActivity && stats.recentActivity.length > 0 ? (
                stats.recentActivity.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-4 rounded-lg border hover-elevate"
                    data-testid={`row-subscription-${sub.id}`}
                  >
                    <div className="flex-1">
                      <p className="font-medium" data-testid={`text-user-${sub.id}`}>{sub.userName}</p>
                      <p className="text-sm text-muted-foreground">{sub.serviceName}</p>
                      <p className="text-xs text-muted-foreground">Código: {sub.subscriptionCode}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={sub.status as any} />
                      <div className="text-right">
                        <p className="font-semibold" data-testid={`text-amount-${sub.id}`}>{formatCurrency(sub.amount)}</p>
                        <p className="text-xs text-muted-foreground">Pagado: {formatCurrency(sub.paidAmount)}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No hay suscripciones recientes
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
