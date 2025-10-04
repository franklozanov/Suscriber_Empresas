import { PlanCard } from "@/components/PlanCard";

//todo: remove mock functionality
const mockPlans = [
  {
    id: "basic",
    name: "Plan Básico",
    price: "$50.000",
    interval: "mes",
    features: [
      "Hasta 3 usuarios",
      "Pagos recurrentes",
      "Facturación básica",
      "Soporte por email",
    ],
  },
  {
    id: "professional",
    name: "Plan Profesional",
    price: "$150.000",
    interval: "mes",
    recommended: true,
    features: [
      "Hasta 10 usuarios",
      "Facturación electrónica DIAN",
      "Soporte prioritario",
      "Análisis avanzado",
      "API access",
    ],
  },
  {
    id: "enterprise",
    name: "Plan Empresarial",
    price: "$350.000",
    interval: "mes",
    features: [
      "Usuarios ilimitados",
      "Facturación DIAN completa",
      "Soporte 24/7",
      "Gestor de cuenta dedicado",
      "Integraciones personalizadas",
    ],
  },
];

export default function Plans() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Elige tu Plan</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Planes diseñados para crecer con tu negocio. Cumplimiento total con la
            normativa colombiana.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mockPlans.map((plan) => (
            <PlanCard
              key={plan.id}
              {...plan}
              onSubscribe={() => console.log("Subscribe to", plan.name)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
