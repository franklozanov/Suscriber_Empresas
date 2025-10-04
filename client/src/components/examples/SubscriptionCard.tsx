import { SubscriptionCard } from "../SubscriptionCard";

export default function SubscriptionCardExample() {
  return (
    <div className="p-4 max-w-md">
      <SubscriptionCard
        id="1"
        planName="Plan Profesional"
        price="$150.000 COP"
        status="active"
        currentPeriodEnd="15 Nov 2024"
        paymentMethod="Visa •••• 4242"
        onManage={() => console.log("Manage clicked")}
        onCancel={() => console.log("Cancel clicked")}
      />
    </div>
  );
}
