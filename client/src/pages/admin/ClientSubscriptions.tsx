import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { User, Subscription, Service, Payment } from "@shared/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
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

export default function ClientSubscriptions() {
  const [, params] = useRoute("/admin/clients/:id/subscriptions");
  const [, setLocation] = useLocation();
  const userId = params?.id;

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
                          <Button size="sm" variant="outline" data-testid={`button-view-payments-${subscription.id}`}>
                            Ver Pagos
                          </Button>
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
    </div>
  );
}
