import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ProductCard } from "@/components/ProductCard";
import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { Service, Subscription, InsertSubscription } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// TODO: Replace with actual user ID from auth context when implemented
const TEMP_USER_ID = "temp-user-1";

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedProduct, setSelectedProduct] = useState<Service | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { toast } = useToast();

  // Fetch all services
  const { data: services = [], isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  // Fetch user subscriptions
  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions/user", TEMP_USER_ID],
    queryFn: () => fetch(`/api/subscriptions/user/${TEMP_USER_ID}`).then(res => res.json()),
  });

  // Create subscription mutation
  const createSubscriptionMutation = useMutation({
    mutationFn: async (newSubscription: InsertSubscription) => {
      const res = await apiRequest("POST", "/api/subscriptions", newSubscription);
      return await res.json() as Subscription;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/user", TEMP_USER_ID] });
      toast({
        title: "Suscripción creada",
        description: "Tu suscripción ha sido creada exitosamente",
      });
      setModalOpen(false);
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

  const handleViewDetails = (serviceId: string) => {
    setLocation(`/service/${serviceId}`);
  };

  const handleConfirmSubscription = async (data: {
    productId: string;
    initialPayment: number;
    installments: number;
  }) => {
    if (!selectedProduct) return;

    // Generate subscription code (SR + 4 digits)
    const subscriptionCode = `SR${String(subscriptions.length + 1).padStart(4, '0')}`;
    
    // Calculate next payment date based on frequency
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

    const newSubscription: InsertSubscription = {
      userId: TEMP_USER_ID,
      serviceId: selectedProduct.id,
      subscriptionCode,
      totalAmount: selectedProduct.price,
      paidAmount: data.initialPayment.toString(),
      totalInstallments: data.installments,
      paidInstallments: 0,
      nextPaymentDate,
      frequency: selectedProduct.paymentFrequency,
      status: "active",
    };

    createSubscriptionMutation.mutate(newSubscription);
  };

  // Get service IDs that have active subscriptions
  const subscribedServiceIds = new Set(
    subscriptions
      .filter(sub => sub.status === "active")
      .map(sub => sub.serviceId)
  );

  const subscribedServices = services.filter(s => subscribedServiceIds.has(s.id));
  const availableServices = services.filter(s => !subscribedServiceIds.has(s.id));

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
        {subscribedServices.length > 0 && (
          <div className="mb-8 sm:mb-10">
            <div className="flex items-center gap-2 mb-4 sm:mb-6">
              <h2 className="text-xl sm:text-2xl font-bold">Mis Suscripciones Activas</h2>
              <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-primary text-primary-foreground text-xs sm:text-sm font-medium">
                {subscribedServices.length}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
              {subscribedServices.map((service) => {
                const subscription = subscriptions.find(sub => sub.serviceId === service.id && sub.status === "active");
                return (
                  <ProductCard
                    key={service.id}
                    id={service.id}
                    code={service.code}
                    name={service.name}
                    description={service.description}
                    price={parseFloat(service.price)}
                    paymentFrequency={service.paymentFrequency}
                    maxInstallments={service.maxInstallments}
                    isSubscribed={true}
                    startDate={service.startDate ? new Date(service.startDate).toISOString().split('T')[0] : ""}
                    endDate={service.endDate ? new Date(service.endDate).toISOString().split('T')[0] : ""}
                    includes={service.includes}
                    onViewDetails={() => handleViewDetails(service.id)}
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
                paymentFrequency={service.paymentFrequency}
                maxInstallments={service.maxInstallments}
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
          description: selectedProduct.description,
          price: parseFloat(selectedProduct.price),
          paymentFrequency: selectedProduct.paymentFrequency,
          maxInstallments: selectedProduct.maxInstallments,
          includes: selectedProduct.includes,
        } : null}
        onConfirm={handleConfirmSubscription}
      />
    </div>
  );
}
