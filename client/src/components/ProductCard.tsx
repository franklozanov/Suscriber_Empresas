import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Calendar } from "lucide-react";

const formatDate = (dateString?: string) => {
  if (!dateString) return "";
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'America/Bogota'
  }).format(new Date(dateString));
};

interface ProductCardProps {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  isSubscribed?: boolean;
  isPending?: boolean;
  startDate?: string;
  endDate?: string;
  nextPaymentDate?: string;
  cutoffDate?: string;
  includes?: string[];
  onSubscribe?: () => void;
  onViewDetails?: () => void;
  onAddSubscription?: () => void;
  subscribeButtonText?: string;
}

export function ProductCard({
  id,
  code,
  name,
  description,
  price,
  imageUrl,
  isSubscribed = false,
  isPending = false,
  startDate,
  endDate,
  nextPaymentDate,
  cutoffDate,
  includes = [],
  onSubscribe,
  onViewDetails,
  onAddSubscription,
  subscribeButtonText = "Suscribirse",
}: ProductCardProps) {
  return (
    <Card 
      className={`overflow-hidden hover-elevate ${isSubscribed ? 'border-primary/50' : ''}`}
      data-testid={`card-product-${id}`}
    >
      <CardHeader className="p-0">
        <div className="relative h-28 sm:h-32 bg-muted flex items-center justify-center">
          {imageUrl ? (
            <img 
              src={imageUrl} 
              alt={name} 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-lg sm:text-xl md:text-2xl font-bold text-muted-foreground/20 text-center px-2 sm:px-4 line-clamp-2">
              {name}
            </div>
          )}
          {isSubscribed && (
            <div className="absolute top-2 right-2 sm:top-3 sm:right-3 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-primary flex items-center justify-center">
              <Check className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4 pb-3 px-4">
        {!isSubscribed && (
          <>
            <h3 className="text-base sm:text-lg font-semibold mb-2 line-clamp-2" data-testid={`text-product-name-${id}`}>
              {name}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mb-3 line-clamp-2">
              {description}
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold" data-testid={`text-product-price-${id}`}>
                ${price.toLocaleString('es-CO')}
              </span>
              <span className="text-xs sm:text-sm text-muted-foreground">COP</span>
            </div>
          </>
        )}
        
        {isSubscribed && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm pb-2 border-b">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Inicio:</span>
                <span className="font-medium" data-testid={`text-start-date-${id}`}>
                  {formatDate(startDate)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm pb-2 border-b">
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Fin:</span>
                <span className="font-medium" data-testid={`text-end-date-${id}`}>
                  {formatDate(endDate)}
                </span>
              </div>
            </div>
            
            {nextPaymentDate && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm pb-2 border-b">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-chart-2" />
                  <span className="text-muted-foreground">Próximo Pago:</span>
                  <span className="font-semibold text-chart-2" data-testid={`text-next-payment-${id}`}>
                    {formatDate(nextPaymentDate)}
                  </span>
                </div>
              </div>
            )}
            
            {cutoffDate && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm pb-2 border-b">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-destructive" />
                  <span className="text-muted-foreground">Fecha de Corte:</span>
                  <span className="font-semibold text-destructive" data-testid={`text-cutoff-date-${id}`}>
                    {formatDate(cutoffDate)}
                  </span>
                </div>
              </div>
            )}
            
            {includes.length > 0 && (
              <div>
                <p className="text-xs sm:text-sm font-medium mb-1.5 flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-chart-2" />
                  Incluye:
                </p>
                <ul className="space-y-0.5" data-testid={`includes-list-${id}`}>
                  {includes.slice(0, 3).map((item, index) => (
                    <li key={index} className="flex items-start gap-1.5 text-xs sm:text-sm">
                      <Check className="h-3 w-3 text-chart-2 mt-0.5 flex-shrink-0" />
                      <span className="text-muted-foreground line-clamp-1">{item}</span>
                    </li>
                  ))}
                  {includes.length > 3 && (
                    <li className="text-xs text-muted-foreground pl-4">
                      +{includes.length - 3} más
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col gap-2 pt-3 px-4 border-t">
        {isSubscribed ? (
          <>
            <div className="w-full text-center py-1">
              <Badge variant="default" className="text-xs sm:text-sm">
                <Check className="h-3 w-3 mr-1" />
                Suscrito
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={onViewDetails}
              data-testid={`button-view-details-${id}`}
            >
              Ver Detalles
            </Button>
            {onAddSubscription && (
              <Button
                variant="default"
                size="sm"
                className="w-full"
                onClick={onAddSubscription}
                data-testid={`button-add-subscription-${id}`}
              >
                Agregar Suscripción Adicional
              </Button>
            )}
          </>
        ) : isPending ? (
          <>
            <div className="w-full text-center py-1">
              <Badge className="text-xs sm:text-sm bg-orange-500 text-white hover:bg-orange-600">
                Pendiente de pago
              </Badge>
            </div>
            <Button
              size="sm"
              className="w-full bg-orange-500 hover:bg-orange-600 text-white"
              onClick={onSubscribe}
              data-testid={`button-subscribe-product-${id}`}
            >
              {subscribeButtonText}
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            className="w-full"
            onClick={onSubscribe}
            data-testid={`button-subscribe-product-${id}`}
          >
            {subscribeButtonText}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
