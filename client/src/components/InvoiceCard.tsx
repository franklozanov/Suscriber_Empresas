import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { Download, FileText } from "lucide-react";

interface InvoiceCardProps {
  id: string;
  invoiceNumber: string;
  amount: string;
  status: "paid" | "failed" | "void";
  issuedDate: string;
  hasPdf?: boolean;
  onDownload?: () => void;
}

export function InvoiceCard({
  id,
  invoiceNumber,
  amount,
  status,
  issuedDate,
  hasPdf = true,
  onDownload,
}: InvoiceCardProps) {
  return (
    <Card className="hover-elevate" data-testid={`card-invoice-${id}`}>
      <CardContent className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
            <FileText className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="font-medium" data-testid={`text-invoice-number-${id}`}>
                {invoiceNumber}
              </p>
              <StatusBadge status={status} />
            </div>
            <p className="text-sm text-muted-foreground">{issuedDate}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="font-semibold text-lg" data-testid={`text-amount-${id}`}>
            {amount}
          </p>
          {hasPdf && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onDownload}
              data-testid={`button-download-invoice-${id}`}
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
