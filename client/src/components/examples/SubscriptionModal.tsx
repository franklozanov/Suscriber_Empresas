import { useState } from "react";
import { SubscriptionModal } from "../SubscriptionModal";
import { Button } from "@/components/ui/button";

export default function SubscriptionModalExample() {
  const [open, setOpen] = useState(false);

  const mockProduct = {
    id: "1",
    code: "SRV001",
    name: "Servicio Premium",
    price: 150000,
    paymentFrequency: "monthly",
    maxInstallments: 12,
  };

  return (
    <div className="p-4">
      <Button onClick={() => setOpen(true)}>Abrir Modal de Suscripción</Button>
      <SubscriptionModal
        open={open}
        onClose={() => setOpen(false)}
        product={mockProduct}
        onConfirm={(data) => console.log("Confirmed:", data)}
      />
    </div>
  );
}
