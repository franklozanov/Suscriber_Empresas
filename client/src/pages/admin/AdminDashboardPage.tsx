import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Package, CreditCard, TrendingUp, Calendar, Bell, AlertCircle, Loader2, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Link } from "wouter";

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [daysBefore, setDaysBefore] = useState("3");

  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ["/api/admin/stats"],
  });

  const sendRemindersMutation = useMutation({
    mutationFn: async (days: number) => {
      const response = await fetch("/api/admin/subscriptions/send-payment-reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ daysBefore: days }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Error al enviar recordatorios");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Recordatorios enviados",
        description: `Se enviaron ${data.sent} recordatorio(s) de pago exitosamente${data.failed > 0 ? `. ${data.failed} fallidos` : ''}`,
      });
      setReminderDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error al enviar recordatorios",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendReminders = () => {
    const days = parseInt(daysBefore);
    if (isNaN(days) || days < 1 || days > 30) {
      toast({
        title: "Error",
        description: "Por favor ingresa un número válido entre 1 y 30 días",
        variant: "destructive",
      });
      return;
    }
    sendRemindersMutation.mutate(days);
  };

  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(numValue);
  };

  const statCards = [
    {
      title: "Clientes Activos",
      value: stats?.activeClients || 0,
      description: "Con suscripciones activas",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-100",
      link: "/admin/clients",
    },
    {
      title: "Servicios Activos",
      value: stats?.totalServices || 0,
      description: "Servicios disponibles",
      icon: Package,
      color: "text-green-600",
      bgColor: "bg-green-100",
      link: "/admin/services",
    },
    {
      title: "Suscripciones Activas",
      value: stats?.activeSubscriptions || 0,
      description: "Suscripciones vigentes",
      icon: CreditCard,
      color: "text-purple-600",
      bgColor: "bg-purple-100",
      link: "/admin/clients",
    },
    {
      title: "Ingresos del Mes",
      value: formatCurrency(stats?.monthlyRevenue || 0),
      description: "Pagos recibidos",
      icon: TrendingUp,
      color: "text-orange-600",
      bgColor: "bg-orange-100",
      link: "/admin/clients",
    },
    {
      title: "Saldos Vencidos",
      value: formatCurrency(stats?.overdueAmount || 0),
      description: `${stats?.overdueSubscriptionsCount || 0} suscripciones en mora`,
      icon: AlertTriangle,
      color: "text-red-600",
      bgColor: "bg-red-100",
      link: "/admin/clients",
    },
  ];

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard Administrativo</h1>
          <p className="text-muted-foreground mt-1">
            Bienvenido al panel de control del sistema
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-16 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-dashboard-title">
          Dashboard Administrativo
        </h1>
        <p className="text-muted-foreground mt-1">
          Bienvenido al panel de control del sistema
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat) => (
          <Link key={stat.title} href={stat.link}>
            <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, "-")}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`h-8 w-8 rounded-full ${stat.bgColor} flex items-center justify-center`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid={`text-stat-${stat.title.toLowerCase().replace(/\s+/g, "-")}`}>
                  {stat.value}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Suscripciones Recientes</CardTitle>
            <CardDescription>
              Últimas suscripciones creadas en el sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.recentActivity?.length > 0 ? (
                stats.recentActivity.map((activity: any) => (
                  <div 
                    key={activity.id} 
                    className="flex items-start gap-3 p-3 rounded-lg border hover-elevate"
                    data-testid={`row-recent-activity-${activity.id}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{activity.userName}</p>
                        <Badge variant={activity.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                          {activity.status === 'active' ? 'Activa' : activity.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {activity.serviceName} - {activity.subscriptionCode}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(activity.paidAmount)} de {formatCurrency(activity.amount)} pagado
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(activity.createdAt), "dd MMM yyyy", { locale: es })}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay suscripciones recientes
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Próximos Pagos</CardTitle>
            <CardDescription>
              Suscripciones con pagos programados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats?.upcomingPayments?.length > 0 ? (
                stats.upcomingPayments.map((payment: any) => (
                  <div 
                    key={payment.id} 
                    className="flex items-start gap-3 p-3 rounded-lg border hover-elevate"
                    data-testid={`row-upcoming-payment-${payment.id}`}
                  >
                    <Calendar className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{payment.userName}</p>
                      <p className="text-xs text-muted-foreground">
                        {payment.serviceName} - {payment.subscriptionCode}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm">{formatCurrency(payment.remainingAmount)}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(payment.nextPaymentDate), "dd MMM", { locale: es })}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No hay pagos próximos programados
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Recordatorios de Pago
              </CardTitle>
              <CardDescription>
                Enviar recordatorios automáticos a clientes con pagos próximos
              </CardDescription>
            </div>
            <Button
              onClick={() => setReminderDialogOpen(true)}
              data-testid="button-send-reminders"
            >
              <Bell className="h-4 w-4 mr-2" />
              Enviar Recordatorios
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 rounded-lg border bg-muted/50">
              <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium">
                  Recordatorios automáticos por correo electrónico
                </p>
                <p className="text-xs text-muted-foreground">
                  Se enviarán recordatorios a todos los clientes con suscripciones activas cuyo próximo pago esté dentro del período especificado. Los correos incluyen el monto a pagar, la fecha de vencimiento y el período de gracia.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={reminderDialogOpen} onOpenChange={setReminderDialogOpen}>
        <DialogContent data-testid="dialog-send-reminders">
          <DialogHeader>
            <DialogTitle>Enviar Recordatorios de Pago</DialogTitle>
            <DialogDescription>
              Configura cuántos días antes del pago programado se deben enviar los recordatorios
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="daysBefore">Días antes del próximo pago</Label>
              <Input
                id="daysBefore"
                type="number"
                min="1"
                max="30"
                value={daysBefore}
                onChange={(e) => setDaysBefore(e.target.value)}
                placeholder="3"
                data-testid="input-days-before"
              />
              <p className="text-xs text-muted-foreground">
                Se enviarán recordatorios a todas las suscripciones activas con pagos programados dentro de los próximos {daysBefore || "N"} días
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReminderDialogOpen(false)}
              disabled={sendRemindersMutation.isPending}
              data-testid="button-cancel-reminders"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSendReminders}
              disabled={sendRemindersMutation.isPending}
              data-testid="button-confirm-reminders"
            >
              {sendRemindersMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Bell className="h-4 w-4 mr-2" />
                  Enviar Recordatorios
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
