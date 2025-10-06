import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp, Package, DollarSign, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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

export default function WorkCenterDashboard() {
  const { data: dashboardData, isLoading } = useQuery<any>({
    queryKey: ["/api/dashboard/work-center"],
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

  const statCards = [
    {
      title: "Ingresos del Mes",
      value: formatCurrency(dashboardData?.monthlyRevenue || 0),
      description: "Total recaudado",
      icon: DollarSign,
    },
    {
      title: "Suscripciones Activas",
      value: dashboardData?.activeSubscriptions || 0,
      description: "Clientes activos",
      icon: Package,
    },
    {
      title: "Suscripciones Pendientes",
      value: dashboardData?.pendingSubscriptions || 0,
      description: "Requieren atención",
      icon: AlertCircle,
    },
    {
      title: "Equipo de Ventas",
      value: dashboardData?.topSalespeople?.length || 0,
      description: "Vendedores activos",
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6 p-6" data-testid="dashboard-work-center">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-dashboard-title">Gestión Operativa del Centro</h1>
        <p className="text-muted-foreground">Panel de control para Administradores de Centro</p>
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

      <div className="grid gap-4 md:grid-cols-2">
        <Card data-testid="card-top-salespeople">
          <CardHeader>
            <CardTitle>Rendimiento del Equipo</CardTitle>
            <CardDescription>Top vendedores del mes</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendedor</TableHead>
                  <TableHead className="text-right">Suscripciones</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboardData?.topSalespeople?.map((salesperson: any, idx: number) => (
                  <TableRow key={salesperson.salespersonId} data-testid={`row-salesperson-${idx}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{idx + 1}</Badge>
                        {salesperson.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {salesperson.subscriptionsSold}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(salesperson.revenue)}
                    </TableCell>
                  </TableRow>
                )) || (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No hay datos disponibles
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card data-testid="card-upcoming-payments">
          <CardHeader>
            <CardTitle>Próximos Pagos</CardTitle>
            <CardDescription>Suscripciones con pagos pendientes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dashboardData?.upcomingPayments?.slice(0, 5).map((payment: any, idx: number) => (
                <div 
                  key={payment.subscriptionCode} 
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  data-testid={`payment-item-${idx}`}
                >
                  <div>
                    <p className="font-medium text-sm">{payment.subscriptionCode}</p>
                    <p className="text-xs text-muted-foreground">
                      {payment.nextPaymentDate 
                        ? format(new Date(payment.nextPaymentDate), "d 'de' MMMM, yyyy", { locale: es })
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
