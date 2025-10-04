import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PlanCardProps {
  id: string;
  name: string;
  price: string;
  interval: string;
  features: string[];
  recommended?: boolean;
  onSubscribe?: () => void;
}

export function PlanCard({
  id,
  name,
  price,
  interval,
  features,
  recommended,
  onSubscribe,
}: PlanCardProps) {
  return (
    <Card 
      className={`relative overflow-hidden ${recommended ? 'border-primary' : ''}`}
      data-testid={`card-plan-${id}`}
    >
      {recommended && (
        <div className="absolute top-4 right-4">
          <Badge variant="default">Recomendado</Badge>
        </div>
      )}
      <CardHeader className="space-y-1 pb-4">
        <h3 className="text-xl font-semibold">{name}</h3>
        <div className="pt-2">
          <span className="text-4xl font-bold">{price}</span>
          <span className="text-muted-foreground ml-2">/ {interval}</span>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-2">
              <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <span className="text-sm">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="pt-6">
        <Button
          className="w-full"
          variant={recommended ? "default" : "outline"}
          onClick={onSubscribe}
          data-testid={`button-subscribe-plan-${id}`}
        >
          Suscribirse
        </Button>
      </CardFooter>
    </Card>
  );
}
