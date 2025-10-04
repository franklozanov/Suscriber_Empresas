import { Badge } from "@/components/ui/badge";

type Status = "active" | "past_due" | "canceled" | "trialing" | "paid" | "failed" | "void";

interface StatusBadgeProps {
  status: Status;
}

const statusConfig: Record<Status, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  active: { label: "Activa", variant: "default" },
  trialing: { label: "Prueba", variant: "secondary" },
  past_due: { label: "Vencida", variant: "outline" },
  canceled: { label: "Cancelada", variant: "secondary" },
  paid: { label: "Pagada", variant: "default" },
  failed: { label: "Fallida", variant: "destructive" },
  void: { label: "Anulada", variant: "secondary" },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge variant={config.variant} className="text-xs" data-testid={`badge-status-${status}`}>
      {config.label}
    </Badge>
  );
}
