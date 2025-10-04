import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";

interface ProductCardProps {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  isSubscribed?: boolean;
  onSubscribe?: () => void;
  onViewDetails?: () => void;
}

export function ProductCard({
  id,
  code,
  name,
  description,
  price,
  imageUrl,
  isSubscribed = false,
  onSubscribe,
  onViewDetails,
}: ProductCardProps) {
  return (
    <Card 
      className={`overflow-hidden hover-elevate ${isSubscribed ? 'border-primary/50' : ''}`}
      data-testid={`card-product-${id}`}
    >
      <CardHeader className="p-0">
        <div className="relative h-48 bg-muted flex items-center justify-center">
          {imageUrl ? (
            <img 
              src={imageUrl} 
              alt={name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-6xl font-bold text-muted-foreground/20">
              {code}
            </div>
          )}
          {isSubscribed && (
            <div className="absolute top-4 right-4 h-10 w-10 rounded-full bg-primary flex items-center justify-center">
              <Check className="h-6 w-6 text-primary-foreground" />
            </div>
          )}
          <div className="absolute top-4 left-4">
            <Badge variant="secondary" className="font-mono">
              {code}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <h3 className="text-xl font-semibold mb-2" data-testid={`text-product-name-${id}`}>
          {name}
        </h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {description}
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold" data-testid={`text-product-price-${id}`}>
            ${price.toLocaleString('es-CO')}
          </span>
          <span className="text-muted-foreground">COP</span>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 pt-4 border-t">
        {isSubscribed ? (
          <>
            <div className="w-full text-center py-2">
              <Badge variant="default" className="text-sm">
                <Check className="h-3 w-3 mr-1" />
                Suscrito
              </Badge>
            </div>
            <Button
              variant="outline"
              className="w-full"
              onClick={onViewDetails}
              data-testid={`button-view-details-${id}`}
            >
              Ver Detalles
            </Button>
          </>
        ) : (
          <Button
            className="w-full"
            onClick={onSubscribe}
            data-testid={`button-subscribe-product-${id}`}
          >
            Suscribirse
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
