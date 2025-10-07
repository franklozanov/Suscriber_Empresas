import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ProductCard } from "@/components/ProductCard";
import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { Service, Subscription, InsertSubscription } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedProduct, setSelectedProduct] = useState<Service | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch all services
  const { data: services = [], isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  // Fetch user subscriptions
  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions/my-subscriptions"],
  });

  // Create subscription mutation
  const createSubscriptionMutation = useMutation({
    mutationFn: async (data: { subscription: InsertSubscription; initialPayment: number }) => {
      const res = await apiRequest("POST", "/api/subscriptions", data.subscription);
      return { subscription: await res.json() as Subscription, initialPayment: data.initialPayment };
    },
    onSuccess: (data: { subscription: Subscription; initialPayment: number }) => {
      setModalOpen(false);
      setLocation(`/payment/${data.subscription.id}?amount=${data.initialPayment}`);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear la suscripción",
        variant: "destructive",
      });
    },
  });

  const handleSubscribe = (service: Service) => {
    setSelectedProduct(service);
    setModalOpen(true);
  };

  const handleAddSubscription = (service: Service) => {
    setSelectedProduct(service);
    setModalOpen(true);
  };

  const handleViewDetails = (serviceId: string) => {
    setLocation(`/service/${serviceId}`);
  };

  const handleConfirmSubscription = async (data: {
    productId: string;
    initialPayment: number;
    installments: number;
    consecutive: string;
  }) => {
    if (!selectedProduct) return;

    const subscriptionCode = `SR${data.consecutive}`;
    
    const nextPaymentDate = new Date();
    const frequency = selectedProduct.paymentFrequency.toLowerCase();
    
    if (frequency === "mensual" || frequency === "monthly") {
      nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    } else if (frequency === "semanal" || frequency === "weekly") {
      nextPaymentDate.setDate(nextPaymentDate.getDate() + 7);
    } else if (frequency === "quincenal" || frequency === "biweekly") {
      nextPaymentDate.setDate(nextPaymentDate.getDate() + 15);
    } else if (frequency === "diaria" || frequency === "daily") {
      nextPaymentDate.setDate(nextPaymentDate.getDate() + 1);
    }

    const newSubscription: any = {
      serviceId: selectedProduct.id,
      subscriptionCode,
      consecutive: data.consecutive,
      totalAmount: selectedProduct.price,
      paidAmount: "0",
      totalInstallments: data.installments,
      paidInstallments: 0,
      nextPaymentDate,
      frequency: selectedProduct.paymentFrequency,
      status: "pending",
    };

    createSubscriptionMutation.mutate({
      subscription: newSubscription as InsertSubscription,
      initialPayment: data.initialPayment
    });
  };

  // Get service IDs that have active or inactive subscriptions
  const subscribedServiceIds = new Set(
    subscriptions
      .filter(sub => sub.status === "active" || sub.status === "inactive")
      .map(sub => sub.serviceId)
  );

  const subscribedServices = services.filter(s => subscribedServiceIds.has(s.id));
  const availableServices = services.filter(s => !subscribedServiceIds.has(s.id));
  
  // Separate active and inactive subscriptions
  const activeSubscriptions = subscriptions.filter(sub => sub.status === "active");
  const inactiveSubscriptions = subscriptions.filter(sub => sub.status === "inactive");

  const isLoading = servicesLoading || subscriptionsLoading;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando servicios...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {inactiveSubscriptions.length > 0 && (
          <div className="mb-8 sm:mb-10">
            <div className="flex items-center gap-2 mb-4 sm:mb-6">
              <h2 className="text-xl sm:text-2xl font-bold">Suscripciones Inactivas</h2>
              <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-orange-500 text-white text-xs sm:text-sm font-medium">
                {inactiveSubscriptions.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
              {inactiveSubscriptions.map((subscription: any) => {
                const service = subscription.service || services.find((s: Service) => s.id === subscription.serviceId);
                if (!service) return null;
                return (
                  <ProductCard
                    key={subscription.id}
                    id={service.id}
                    code={service.code}
                    name={service.name}
                    description={service.description}
                    price={parseFloat(service.price)}
                    isSubscribed={false}
                    isPending={true}
                    startDate={service.startDate ? new Date(service.startDate).toISOString() : ""}
                    endDate={service.endDate ? new Date(service.endDate).toISOString() : ""}
                    includes={service.includes}
                    onSubscribe={() => setLocation(`/payment/${subscription.id}`)}
                    subscribeButtonText="Completar pago"
                  />
                );
              })}
            </div>
          </div>
        )}

        {activeSubscriptions.length > 0 && (
          <div className="mb-8 sm:mb-10">
            <div className="flex items-center gap-2 mb-4 sm:mb-6">
              <h2 className="text-xl sm:text-2xl font-bold">Mis Suscripciones Activas</h2>
              <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-primary text-primary-foreground text-xs sm:text-sm font-medium">
                {activeSubscriptions.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
              {activeSubscriptions.map((subscription: any) => {
                const service = subscription.service || services.find((s: Service) => s.id === subscription.serviceId);
                if (!service) return null;
                
                const gracePeriodDays = service.gracePeriodDays || 3;
                let cutoffDate = null;
                
                if (subscription.nextPaymentDate) {
                  const nextPaymentDate = new Date(subscription.nextPaymentDate);
                  cutoffDate = new Date(nextPaymentDate);
                  cutoffDate.setDate(cutoffDate.getDate() + gracePeriodDays);
                }
                
                return (
                  <ProductCard
                    key={subscription.id}
                    id={service.id}
                    code={service.code}
                    name={service.name}
                    description={service.description}
                    price={parseFloat(service.price)}
                    isSubscribed={true}
                    startDate={service.startDate ? new Date(service.startDate).toISOString() : ""}
                    endDate={service.endDate ? new Date(service.endDate).toISOString() : ""}
                    nextPaymentDate={subscription.nextPaymentDate}
                    cutoffDate={cutoffDate ? cutoffDate.toISOString() : undefined}
                    includes={service.includes}
                    onViewDetails={() => handleViewDetails(service.id)}
                    onAddSubscription={() => handleAddSubscription(service)}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="mb-4 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-1.5 sm:mb-2">Servicios Disponibles</h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Explora y suscríbete a nuestros servicios con planes de pago flexibles
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {availableServices.map((service) => (
              <ProductCard
                key={service.id}
                id={service.id}
                code={service.code}
                name={service.name}
                description={service.description}
                price={parseFloat(service.price)}
                isSubscribed={false}
                startDate=""
                endDate=""
                includes={service.includes}
                onSubscribe={() => handleSubscribe(service)}
              />
            ))}
          </div>
        </div>
      </div>

      <SubscriptionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        product={selectedProduct ? {
          id: selectedProduct.id,
          code: selectedProduct.code,
          name: selectedProduct.name,
          price: parseFloat(selectedProduct.price),
          paymentFrequency: selectedProduct.paymentFrequency,
          maxInstallments: selectedProduct.maxInstallments,
        } : null}
        onConfirm={handleConfirmSubscription}
      />
    </div>
  );
}
