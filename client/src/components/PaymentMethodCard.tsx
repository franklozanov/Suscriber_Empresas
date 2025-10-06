import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Edit, Trash2 } from "lucide-react";

interface PaymentMethodCardProps {
  last4: string;
  brand: string;
  expiryMonth: string;
  expiryYear: string;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function PaymentMethodCard({
  last4,
  brand,
  expiryMonth,
  expiryYear,
  onEdit,
  onDelete,
}: PaymentMethodCardProps) {
  return (
    <Card data-testid="card-payment-method">
      <CardContent className="flex items-center justify-between p-6">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <CreditCard className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="font-medium capitalize" data-testid="text-card-brand">
              {brand} •••• {last4}
            </p>
            <p className="text-sm text-muted-foreground" data-testid="text-card-expiry">
              Vence {expiryMonth}/{expiryYear}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon"
            onClick={onEdit}
            data-testid="button-edit-payment"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="icon"
            onClick={onDelete}
            data-testid="button-delete-payment"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
