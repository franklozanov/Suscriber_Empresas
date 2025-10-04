import { ProductCard } from "../ProductCard";

export default function ProductCardExample() {
  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
      <ProductCard
        id="1"
        code="SRV001"
        name="Servicio Premium"
        description="Acceso completo a todas las funcionalidades premium"
        price={150000}
        isSubscribed={true}
        onViewDetails={() => console.log("View details")}
      />
      <ProductCard
        id="2"
        code="SRV002"
        name="Servicio Básico"
        description="Plan básico con funcionalidades esenciales"
        price={50000}
        isSubscribed={false}
        onSubscribe={() => console.log("Subscribe")}
      />
    </div>
  );
}
