import { SubscriptionCard } from "@/components/SubscriptionCard";
import { InvoiceCard } from "@/components/InvoiceCard";
import { PaymentMethodCard } from "@/components/PaymentMethodCard";
import { StatsCard } from "@/components/StatsCard";
import { CreditCard, FileText, TrendingUp } from "lucide-react";

//todo: remove mock functionality
const mockSubscription = {
  id: "1",
  planName: "Plan Profesional",
  price: "$150.000 COP",
  status: "active" as const,
  currentPeriodEnd: "15 Nov 2024",
  paymentMethod: "Visa •••• 4242",
};

//todo: remove mock functionality
const mockInvoices = [
  {
    id: "1",
    invoiceNumber: "INV-2024-001",
    amount: "$150.000 COP",
    status: "paid" as const,
    issuedDate: "15 Oct 2024",
  },
  {
    id: "2",
    invoiceNumber: "INV-2024-002",
    amount: "$150.000 COP",
    status: "paid" as const,
    issuedDate: "15 Sep 2024",
  },
];

export default function Dashboard() {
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
            value="$150.000"
            icon={TrendingUp}
          />
          <StatsCard
            title="Facturas"
            value="12"
            icon={FileText}
          />
          <StatsCard
            title="Métodos de Pago"
            value="1"
            icon={CreditCard}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div>
            <h2 className="text-xl font-semibold mb-4">Suscripción Actual</h2>
            <SubscriptionCard
              {...mockSubscription}
              onManage={() => console.log("Manage subscription")}
              onCancel={() => console.log("Cancel subscription")}
            />
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-4">Método de Pago</h2>
            <PaymentMethodCard
              last4="4242"
              brand="visa"
              expiryMonth="12"
              expiryYear="25"
              onUpdate={() => console.log("Update payment method")}
            />
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Facturas Recientes</h2>
          <div className="space-y-2">
            {mockInvoices.map((invoice) => (
              <InvoiceCard
                key={invoice.id}
                {...invoice}
                onDownload={() => console.log("Download invoice", invoice.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
