import { PaymentMethodCard } from "@/components/PaymentMethodCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, CreditCard } from "lucide-react";

//todo: remove mock functionality
const mockPaymentMethods = [
  {
    id: "1",
    last4: "4242",
    brand: "visa",
    expiryMonth: "12",
    expiryYear: "25",
  },
  {
    id: "2",
    last4: "5555",
    brand: "mastercard",
    expiryMonth: "08",
    expiryYear: "26",
  },
];

export default function PaymentMethods() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Medios de Pago</h1>
            <p className="text-muted-foreground">
              Gestiona tus métodos de pago guardados
            </p>
          </div>
          <Button className="gap-2" data-testid="button-add-payment-method">
            <Plus className="h-4 w-4" />
            Agregar Método
          </Button>
        </div>

        <div className="space-y-4">
          {mockPaymentMethods.map((method) => (
            <PaymentMethodCard
              key={method.id}
              {...method}
              onUpdate={() => console.log("Update payment method:", method.id)}
            />
          ))}

          <Card className="border-dashed hover-elevate">
            <CardContent className="flex flex-col items-center justify-center p-12">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <CreditCard className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold mb-2">Agregar Nuevo Método de Pago</h3>
              <p className="text-sm text-muted-foreground text-center mb-4">
                Acepta tarjetas débito/crédito, PSE, Apple Pay y Google Pay
              </p>
              <Button variant="outline" data-testid="button-add-new-method">
                Agregar Método
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 p-4 rounded-lg bg-muted">
          <h3 className="font-semibold mb-2">Información de Seguridad</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Tus datos de pago están encriptados y seguros</li>
            <li>• Procesamiento PCI DSS compliant a través de Wompi</li>
            <li>• Nunca almacenamos los datos completos de tu tarjeta</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
