import { StatusBadge } from "../StatusBadge";

export default function StatusBadgeExample() {
  return (
    <div className="flex flex-wrap gap-2 p-4">
      <StatusBadge status="active" />
      <StatusBadge status="trialing" />
      <StatusBadge status="past_due" />
      <StatusBadge status="canceled" />
      <StatusBadge status="paid" />
      <StatusBadge status="failed" />
      <StatusBadge status="void" />
    </div>
  );
}
