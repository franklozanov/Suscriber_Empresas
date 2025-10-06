import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Package, DollarSign, Calendar, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export default function SalespersonDashboard() {
  const { data: dashboardData, isLoading } = useQuery<any>({
    queryKey: ["/api/dashboard/salesperson"],
  });

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(numValue);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  const goalProgress = dashboardData?.goalProgress || 0;

  const statCards = [
    {
      title: "Meta del Mes",
      value: `${dashboardData?.newSubscriptionsThisMonth || 0}/${dashboardData?.monthlyGoal || 10}`,
      description: "Suscripciones nuevas",
      icon: Target,
    },
    {
      title: "Mis Ingresos",
      value: formatCurrency(dashboardData?.monthlyRevenue || 0),
      description: "Total del mes",
      icon: DollarSign,
    },
    {
      title: "Suscripciones Activas",
      value: dashboardData?.activeSubscriptions || 0,
      description: "Clientes activos",
      icon: Package,
    },
    {
      title: "Próximos Pagos",
      value: dashboardData?.upcomingPayments?.length || 0,
      description: "Seguimientos pendientes",
      icon: Calendar,
    },
  ];

  return (
    <div className="space-y-6 p-6" data-testid="dashboard-salesperson">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-dashboard-title">Mi Rendimiento y Oportunidades</h1>
        <p className="text-muted-foreground">Panel de control personal</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <Card key={index} data-testid={`card-stat-${index}`}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid={`text-stat-value-${index}`}>{card.value}</div>
                <p className="text-xs text-muted-foreground">{card.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card data-testid="card-goal-progress">
        <CardHeader>
          <CardTitle>Progreso de Meta Personal</CardTitle>
          <CardDescription>
            {dashboardData?.newSubscriptionsThisMonth || 0} de {dashboardData?.monthlyGoal || 10} suscripciones completadas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Progress value={goalProgress} className="h-3" data-testid="progress-goal" />
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">0%</span>
            <span className="font-medium">{goalProgress.toFixed(0)}%</span>
            <span className="text-muted-foreground">100%</span>
          </div>
          {goalProgress >= 100 ? (
            <Badge className="mt-2">¡Meta alcanzada! 🎉</Badge>
          ) : (
            <p className="text-sm text-muted-foreground">
              Faltan {(dashboardData?.monthlyGoal || 10) - (dashboardData?.newSubscriptionsThisMonth || 0)} suscripciones para alcanzar tu meta
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card data-testid="card-sales-by-service">
          <CardHeader>
            <CardTitle>Ventas por Servicio</CardTitle>
            <CardDescription>Distribución del mes actual</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Servicio</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboardData?.salesByService?.map((sale: any, idx: number) => (
                  <TableRow key={idx} data-testid={`row-service-${idx}`}>
                    <TableCell className="font-medium">{sale.serviceName}</TableCell>
                    <TableCell className="text-right">{sale.count}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(sale.revenue)}
                    </TableCell>
                  </TableRow>
                )) || (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No hay ventas este mes
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card data-testid="card-upcoming-payments">
          <CardHeader>
            <CardTitle>Próximos Seguimientos</CardTitle>
            <CardDescription>Pagos pendientes de tus clientes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardData?.upcomingPayments?.slice(0, 5).map((payment: any, idx: number) => (
                <div 
                  key={payment.subscriptionCode} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  data-testid={`payment-item-${idx}`}
                >
                  <div className="flex-1">
                    <p className="font-medium text-sm">{payment.serviceName}</p>
                    <p className="text-xs text-muted-foreground">
                      {payment.subscriptionCode}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {payment.nextPaymentDate 
                        ? format(new Date(payment.nextPaymentDate), "d 'de' MMMM", { locale: es })
                        : 'Fecha no disponible'}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {formatCurrency(payment.remainingAmount)}
                  </Badge>
                </div>
              )) || (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No hay pagos pendientes
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
