import { StatsCard } from "../StatsCard";
import { Users } from "lucide-react";

export default function StatsCardExample() {
  return (
    <div className="p-4 max-w-sm">
      <StatsCard
        title="Suscripciones Activas"
        value="2,345"
        icon={Users}
        trend={{ value: "12%", isPositive: true }}
      />
    </div>
  );
}
