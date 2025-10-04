import { InvoiceCard } from "../InvoiceCard";

export default function InvoiceCardExample() {
  return (
    <div className="p-4 max-w-2xl space-y-2">
      <InvoiceCard
        id="1"
        invoiceNumber="INV-2024-001"
        amount="$150.000 COP"
        status="paid"
        issuedDate="15 Oct 2024"
        onDownload={() => console.log("Download clicked")}
      />
    </div>
  );
}
