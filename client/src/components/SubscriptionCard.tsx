import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { Calendar, CreditCard } from "lucide-react";

interface SubscriptionCardProps {
  id: string;
  planName: string;
  price: string;
  status: "active" | "past_due" | "canceled" | "trialing";
  currentPeriodEnd: string;
  paymentMethod?: string;
  onManage?: () => void;
  onCancel?: () => void;
}

export function SubscriptionCard({
  id,
  planName,
  price,
  status,
  currentPeriodEnd,
  paymentMethod,
  onManage,
  onCancel,
}: SubscriptionCardProps) {
  return (
    <Card className="overflow-hidden" data-testid={`card-subscription-${id}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
        <div>
          <h3 className="font-semibold text-lg">{planName}</h3>
          <p className="text-3xl font-bold mt-1">{price}</p>
        </div>
        <StatusBadge status={status} />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Próximo pago: {currentPeriodEnd}</span>
        </div>
        {paymentMethod && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CreditCard className="h-4 w-4" />
            <span>{paymentMethod}</span>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex gap-2 pt-4 border-t">
        <Button 
          variant="outline" 
          className="flex-1" 
          onClick={onManage}
          data-testid={`button-manage-subscription-${id}`}
        >
          Administrar
        </Button>
        {status === "active" && (
          <Button 
            variant="destructive" 
            className="flex-1" 
            onClick={onCancel}
            data-testid={`button-cancel-subscription-${id}`}
          >
            Cancelar
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
