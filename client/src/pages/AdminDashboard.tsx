import { StatsCard } from "@/components/StatsCard";
import { Users, DollarSign, FileText, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";

//todo: remove mock functionality
const mockSubscriptions = [
  { id: "1", user: "Juan Pérez", plan: "Profesional", status: "active" as const, amount: "$150.000" },
  { id: "2", user: "María García", plan: "Básico", status: "past_due" as const, amount: "$50.000" },
  { id: "3", user: "Carlos López", plan: "Empresarial", status: "active" as const, amount: "$350.000" },
];

export default function AdminDashboard() {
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
          <StatsCard
            title="Suscripciones Activas"
            value="2,345"
            icon={Users}
            trend={{ value: "12%", isPositive: true }}
          />
          <StatsCard
            title="Ingresos Mensuales"
            value="$45M"
            icon={DollarSign}
            trend={{ value: "8%", isPositive: true }}
          />
          <StatsCard
            title="Facturas Emitidas"
            value="1,234"
            icon={FileText}
          />
          <StatsCard
            title="Pagos Fallidos"
            value="23"
            icon={AlertCircle}
            trend={{ value: "5%", isPositive: false }}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Suscripciones Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mockSubscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between p-4 rounded-lg border hover-elevate"
                  data-testid={`row-subscription-${sub.id}`}
                >
                  <div className="flex-1">
                    <p className="font-medium">{sub.user}</p>
                    <p className="text-sm text-muted-foreground">{sub.plan}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={sub.status} />
                    <p className="font-semibold">{sub.amount}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
