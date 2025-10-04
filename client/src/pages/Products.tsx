import { useState } from "react";
import { useLocation } from "wouter";
import { ProductCard } from "@/components/ProductCard";
import { SubscriptionModal } from "@/components/SubscriptionModal";

//todo: remove mock functionality
const mockProducts = [
  {
    id: "1",
    code: "SRV001",
    name: "Servicio Premium",
    description: "Acceso completo a todas las funcionalidades premium con soporte prioritario",
    price: 150000,
    paymentFrequency: "monthly",
    maxInstallments: 12,
    isSubscribed: true,
    startDate: "2024-01-15",
    endDate: "2024-12-31",
    includes: [
      "Acceso a todas las funcionalidades premium",
      "Soporte prioritario 24/7",
      "Almacenamiento ilimitado",
      "Reportes avanzados y analytics",
      "API de integración",
      "Capacitación personalizada",
    ],
  },
  {
    id: "2",
    code: "SRV002",
    name: "Servicio Básico",
    description: "Plan básico con funcionalidades esenciales para comenzar",
    price: 50000,
    paymentFrequency: "monthly",
    maxInstallments: 6,
    isSubscribed: false,
    startDate: "2024-02-01",
    endDate: "2024-11-30",
    includes: [
      "Acceso a funcionalidades básicas",
      "Soporte por email",
      "5 GB de almacenamiento",
      "Reportes básicos",
    ],
  },
  {
    id: "3",
    code: "SRV003",
    name: "Servicio Empresarial",
    description: "Solución completa para empresas con múltiples usuarios y funciones avanzadas",
    price: 350000,
    paymentFrequency: "monthly",
    maxInstallments: 12,
    isSubscribed: false,
    startDate: "2024-01-01",
    endDate: "2025-01-01",
    includes: [
      "Todo lo incluido en Premium",
      "Usuarios ilimitados",
      "Gestión de equipos",
      "SSO y autenticación avanzada",
      "SLA garantizado 99.9%",
      "Gestor de cuenta dedicado",
    ],
  },
  {
    id: "4",
    code: "SRV004",
    name: "Consultoría Especializada",
    description: "Asesoría personalizada con expertos en el área",
    price: 200000,
    paymentFrequency: "weekly",
    maxInstallments: 8,
    isSubscribed: false,
    startDate: "2024-03-01",
    endDate: "2024-09-01",
    includes: [
      "10 horas de consultoría mensual",
      "Asesoría personalizada",
      "Documentación especializada",
      "Seguimiento y reportes",
    ],
  },
];

export default function Products() {
  const [, setLocation] = useLocation();
  const [selectedProduct, setSelectedProduct] = useState<typeof mockProducts[0] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSubscribe = (product: typeof mockProducts[0]) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const handleViewDetails = (productId: string) => {
    setLocation(`/service/${productId}`);
  };

  const handleConfirmSubscription = (data: {
    productId: string;
    initialPayment: number;
    installments: number;
  }) => {
    console.log("Subscription confirmed:", data);
    // Aquí se procesaría la suscripción
  };

  const subscribedProducts = mockProducts.filter((p) => p.isSubscribed);
  const availableProducts = mockProducts.filter((p) => !p.isSubscribed);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {subscribedProducts.length > 0 && (
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-2xl font-bold">Mis Suscripciones Activas</h2>
              <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                {subscribedProducts.length}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subscribedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  {...product}
                  onViewDetails={() => handleViewDetails(product.id)}
                />
              ))}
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
            {availableProducts.map((product) => (
              <ProductCard
                key={product.id}
                {...product}
                onSubscribe={() => handleSubscribe(product)}
              />
            ))}
          </div>
        </div>
      </div>

      <SubscriptionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        product={selectedProduct}
        onConfirm={handleConfirmSubscription}
      />
    </div>
  );
}
