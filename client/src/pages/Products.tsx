import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/ProductCard";
import { SubscriptionModal } from "@/components/SubscriptionModal";
import type { Service, Subscription } from "@shared/schema";

// TODO: Replace with actual user ID from auth context when implemented
const TEMP_USER_ID = "temp-user-1";

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedProduct, setSelectedProduct] = useState<Service | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Fetch all services
  const { data: services = [], isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  // Fetch user subscriptions
  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<Subscription[]>({
    queryKey: ["/api/subscriptions/user", TEMP_USER_ID],
    queryFn: () => fetch(`/api/subscriptions/user/${TEMP_USER_ID}`).then(res => res.json()),
  });

  const handleSubscribe = (service: Service) => {
    setSelectedProduct(service);
    setModalOpen(true);
  };

  const handleViewDetails = (serviceId: string) => {
    setLocation(`/service/${serviceId}`);
  };

  const handleConfirmSubscription = (data: {
    productId: string;
    initialPayment: number;
    installments: number;
  }) => {
    console.log("Subscription confirmed:", data);
    // Aquí se procesaría la suscripción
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
      <div className="max-w-7xl mx-auto px-4 py-8">
        {subscribedServices.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-2xl font-bold">Mis Suscripciones Activas</h2>
              <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                {subscribedServices.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-2">Servicios Disponibles</h2>
            <p className="text-muted-foreground">
              Explora y suscríbete a nuestros servicios con planes de pago flexibles
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
