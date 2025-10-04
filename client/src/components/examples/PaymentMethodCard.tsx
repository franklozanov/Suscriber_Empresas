import { PaymentMethodCard } from "../PaymentMethodCard";

export default function PaymentMethodCardExample() {
  return (
    <div className="p-4 max-w-md">
      <PaymentMethodCard
        last4="4242"
        brand="visa"
        expiryMonth="12"
        expiryYear="25"
        onUpdate={() => console.log("Update clicked")}
      />
    </div>
  );
}
