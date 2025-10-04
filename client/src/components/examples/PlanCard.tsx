import { PlanCard } from "../PlanCard";

export default function PlanCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <PlanCard
        id="1"
        name="Plan Profesional"
        price="$150.000"
        interval="mes"
        recommended={true}
        features={[
          "Hasta 10 usuarios",
          "Facturación electrónica DIAN",
          "Soporte prioritario",
          "Análisis avanzado",
        ]}
        onSubscribe={() => console.log("Subscribe clicked")}
      />
    </div>
  );
}
