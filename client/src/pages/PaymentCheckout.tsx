import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CardPaymentForm, CardData } from "@/components/CardPaymentForm";
import { ArrowLeft, CreditCard, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Subscription, Service, PaymentMethod } from "@shared/schema";

export default function PaymentCheckout() {
  const [, params] = useRoute("/payment/:subscriptionId");
  const [, setLocation] = useLocation();
  const subscriptionId = params?.subscriptionId || "";
  const { toast } = useToast();

  const [cardData, setCardData] = useState<CardData>({
    cardNumber: "",
    cardHolder: "",
    expiryDate: "",
    cvv: "",
    isValid: false,
  });
  const [saveCard, setSaveCard] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const { data: subscription, isLoading: subscriptionLoading } = useQuery<Subscription>({
    queryKey: ["/api/subscriptions", subscriptionId],
    queryFn: async () => {
      const res = await fetch(`/api/subscriptions/${subscriptionId}`);
      if (!res.ok) throw new Error("Suscripción no encontrada");
      return res.json();
    },
    enabled: !!subscriptionId,
  });

  const { data: service, isLoading: serviceLoading } = useQuery<Service>({
    queryKey: ["/api/services", (subscription as any)?.service_id],
    queryFn: async () => {
      const res = await fetch(`/api/services/${(subscription as any)?.service_id}`);
      if (!res.ok) throw new Error("Servicio no encontrado");
      return res.json();
    },
    enabled: !!(subscription as any)?.service_id,
  });

  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const processPaymentMutation = useMutation({
    mutationFn: async (data: { subscriptionId: string; amount: string }) => {
      setProcessingStep("Validando método de pago...");
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setProcessingStep("Verificando fondos...");
      await new Promise(resolve => setTimeout(resolve, 600));
      
      const shouldSimulateError = Math.random() < 0.1;
      if (shouldSimulateError) {
        const errors = [
          "Tarjeta rechazada por el banco",
          "Fondos insuficientes",
          "Transacción rechazada por seguridad",
        ];
        throw new Error(errors[Math.floor(Math.random() * errors.length)]);
      }
      
      setProcessingStep("Procesando pago...");
      await new Promise(resolve => setTimeout(resolve, 600));
      
      await apiRequest("POST", "/api/payments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions", subscriptionId] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/my-subscriptions"] });
      setPaymentSuccess(true);
      setIsProcessing(false);
      setProcessingStep("");
    },
    onError: async (error: Error) => {
      try {
        await apiRequest("PATCH", `/api/subscriptions/${subscriptionId}`, {
          status: "inactive"
        });
        queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/my-subscriptions"] });
      } catch (updateError) {
        console.error("Error updating subscription status:", updateError);
      }
      
      setPaymentError(error.message);
      setIsProcessing(false);
      setProcessingStep("");
    },
  });

  if (subscriptionLoading || serviceLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando información del pago...</p>
      </div>
    );
  }

  if (!subscription || !service) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Información no disponible</h2>
          <p className="text-muted-foreground mb-4">No se pudo cargar la información del pago</p>
          <Button onClick={() => setLocation("/products")} variant="outline">
            Volver a Servicios
          </Button>
        </div>
      </div>
    );
  }

  const totalAmount = parseFloat(subscription.totalAmount);
  const paidAmount = parseFloat(subscription.paidAmount);
  const remainingAmount = totalAmount - paidAmount;
  const remainingInstallments = subscription.totalInstallments - subscription.paidInstallments;
  const suggestedAmount = remainingInstallments > 0 ? remainingAmount / remainingInstallments : remainingAmount;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handlePayment = async () => {
    if (!selectedPaymentMethod && !cardData.isValid) {
      toast({
        title: "Método de pago requerido",
        description: "Por favor ingresa los datos de tu tarjeta o selecciona un método guardado",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);

    if (saveCard && cardData.isValid && !selectedPaymentMethod) {
      try {
        const lastFour = cardData.cardNumber.replace(/\D/g, '').slice(-4);
        const [month, year] = cardData.expiryDate.split('/');
        
        await apiRequest("POST", "/api/payment-methods", {
          type: "card",
          lastFour,
          expiry: `${month}/${year}`,
          tokenWompi: null,
          isDefault: paymentMethods.length === 0,
        });

        queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
        
        toast({
          title: "Tarjeta guardada",
          description: `Tarjeta terminada en ${lastFour} guardada para futuros pagos`,
        });
      } catch (error) {
        console.error("Error saving payment method:", error);
      }
    }

    processPaymentMutation.mutate({
      subscriptionId: subscription.id,
      amount: suggestedAmount.toString(),
    });
  };

  const handleBackToService = () => {
    setLocation(`/service/${(subscription as any).service_id}`);
  };

  const handleCancelPayment = async () => {
    try {
      await apiRequest("PATCH", `/api/subscriptions/${subscription.id}`, {
        status: "inactive"
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/my-subscriptions"] });
      
      toast({
        title: "Pago cancelado",
        description: "La suscripción quedó inactiva. Puedes completar el pago cuando desees.",
        variant: "destructive",
      });
      setLocation("/products");
    } catch (error) {
      console.error("Error updating subscription:", error);
      toast({
        title: "Error",
        description: "Hubo un problema al cancelar. Intenta nuevamente.",
        variant: "destructive",
      });
    }
  };

  const handleRetryPayment = () => {
    setPaymentError(null);
  };

  if (isProcessing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <Loader2 className="h-16 w-16 mx-auto animate-spin text-primary" />
              <h2 className="text-2xl font-bold">Procesando pago</h2>
              <p className="text-muted-foreground">{processingStep}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                <CreditCard className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-2xl font-bold">Error al procesar pago</h2>
              <p className="text-muted-foreground">{paymentError}</p>
              <div className="flex gap-2">
                <Button onClick={handleRetryPayment} className="flex-1" data-testid="button-retry-payment">
                  Reintentar
                </Button>
                <Button onClick={handleCancelPayment} variant="outline" className="flex-1" data-testid="button-cancel-payment">
                  Cancelar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-2xl font-bold">¡Pago exitoso!</h2>
              <p className="text-muted-foreground">
                Tu pago de {formatCurrency(suggestedAmount)} ha sido procesado correctamente
              </p>
              <Button onClick={handleBackToService} className="w-full" data-testid="button-back-to-service">
                Volver al servicio
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="gap-2 mb-6"
          onClick={handleBackToService}
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Método de Pago
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {paymentMethods.length > 0 && (
                  <>
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Métodos guardados</h4>
                      {paymentMethods.map((method) => (
                        <div
                          key={method.id}
                          className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                            selectedPaymentMethod === method.id
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover-elevate'
                          }`}
                          onClick={() => setSelectedPaymentMethod(method.id)}
                          data-testid={`payment-method-${method.id}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <CreditCard className="h-5 w-5 text-muted-foreground" />
                              <div>
                                <p className="font-medium capitalize">
                                  {method.type} •••• {method.lastFour}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Vence {method.expiry}
                                </p>
                              </div>
                            </div>
                            {method.isDefault && (
                              <Badge variant="secondary">Predeterminada</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <Separator />
                  </>
                )}

                <div>
                  <h4 className="font-medium text-sm mb-4">
                    {paymentMethods.length > 0 ? 'O usa una nueva tarjeta' : 'Ingresa los datos de tu tarjeta'}
                  </h4>
                  <CardPaymentForm
                    onCardDataChange={setCardData}
                    onSaveCardChange={setSaveCard}
                    saveCardEnabled={true}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Resumen del pago</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Servicio</p>
                  <p className="font-medium" data-testid="text-service-name">{service.name}</p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Monto total:</span>
                    <span data-testid="text-total-amount">{formatCurrency(totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Pagado:</span>
                    <span data-testid="text-paid-amount">{formatCurrency(paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Saldo:</span>
                    <span data-testid="text-remaining-amount">{formatCurrency(remainingAmount)}</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cuotas restantes:</span>
                    <span data-testid="text-remaining-installments">{remainingInstallments}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">Monto sugerido:</span>
                    <span className="font-bold text-lg" data-testid="text-suggested-amount">
                      {formatCurrency(suggestedAmount)}
                    </span>
                  </div>
                </div>

                <Alert>
                  <AlertDescription className="text-xs">
                    Este es el monto recomendado para esta cuota. Se calculó dividiendo el saldo restante entre las cuotas pendientes.
                  </AlertDescription>
                </Alert>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handlePayment}
                  disabled={isProcessing || (!selectedPaymentMethod && !cardData.isValid)}
                  data-testid="button-process-payment"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Procesando pago...
                    </>
                  ) : (
                    <>Pagar {formatCurrency(suggestedAmount)}</>
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Al continuar, aceptas nuestros términos y condiciones
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
