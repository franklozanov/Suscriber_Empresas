import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Calendar } from "lucide-react";

interface ProductCardProps {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  isSubscribed?: boolean;
  startDate?: string;
  endDate?: string;
  includes?: string[];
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
  startDate,
  endDate,
  includes = [],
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
            <div className="text-5xl font-bold text-muted-foreground/20 text-center px-4">
              {name}
            </div>
          )}
          {isSubscribed && (
            <div className="absolute top-4 right-4 h-10 w-10 rounded-full bg-primary flex items-center justify-center">
              <Check className="h-6 w-6 text-primary-foreground" />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {!isSubscribed && (
          <>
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
          </>
        )}
        
        {isSubscribed && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 text-sm pb-3 border-b">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Inicio:</span>
                <span className="font-medium" data-testid={`text-start-date-${id}`}>
                  {startDate && new Date(startDate).toLocaleDateString('es-CO', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm pb-3 border-b">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Fin:</span>
                <span className="font-medium" data-testid={`text-end-date-${id}`}>
                  {endDate && new Date(endDate).toLocaleDateString('es-CO', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
            
            {includes.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Check className="h-4 w-4 text-chart-2" />
                  Incluye:
                </p>
                <ul className="space-y-1" data-testid={`includes-list-${id}`}>
                  {includes.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <Check className="h-3 w-3 text-chart-2 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground line-clamp-1">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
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
