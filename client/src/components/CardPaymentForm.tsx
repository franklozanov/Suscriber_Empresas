import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CreditCard } from "lucide-react";
import { SiVisa, SiMastercard, SiApplepay, SiGooglepay } from "react-icons/si";

interface CardPaymentFormProps {
  onCardDataChange?: (data: CardData) => void;
  saveCardEnabled?: boolean;
  onSaveCardChange?: (save: boolean) => void;
}

export interface CardData {
  cardNumber: string;
  cardHolder: string;
  expiryDate: string;
  cvv: string;
  isValid: boolean;
}

export function CardPaymentForm({ 
  onCardDataChange, 
  saveCardEnabled = true,
  onSaveCardChange 
}: CardPaymentFormProps) {
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [saveCard, setSaveCard] = useState(false);

  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    const chunks = cleaned.match(/.{1,4}/g) || [];
    return chunks.join(' ').substr(0, 19);
  };

  const formatExpiryDate = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.substr(0, 2) + '/' + cleaned.substr(2, 2);
    }
    return cleaned;
  };

  const getCardType = (number: string): string | null => {
    const cleaned = number.replace(/\D/g, '');
    if (cleaned.startsWith('4')) return 'visa';
    if (cleaned.startsWith('5')) return 'mastercard';
    return null;
  };

  const validateCard = (number: string, holder: string, expiry: string, cvvValue: string): boolean => {
    const cleanedNumber = number.replace(/\D/g, '');
    const [month, year] = expiry.split('/').map(v => parseInt(v, 10));
    
    if (cleanedNumber.length < 15 || cleanedNumber.length > 16) return false;
    if (!holder || holder.length < 3) return false;
    if (!month || !year || month < 1 || month > 12) return false;
    if (cvvValue.length < 3 || cvvValue.length > 4) return false;
    
    return true;
  };

  const handleCardNumberChange = (value: string) => {
    const formatted = formatCardNumber(value);
    setCardNumber(formatted);
    updateCardData(formatted, cardHolder, expiryDate, cvv);
  };

  const handleExpiryDateChange = (value: string) => {
    const formatted = formatExpiryDate(value);
    setExpiryDate(formatted);
    updateCardData(cardNumber, cardHolder, formatted, cvv);
  };

  const handleCvvChange = (value: string) => {
    const cleaned = value.replace(/\D/g, '').substr(0, 4);
    setCvv(cleaned);
    updateCardData(cardNumber, cardHolder, expiryDate, cleaned);
  };

  const handleCardHolderChange = (value: string) => {
    const cleaned = value.toUpperCase().replace(/[^A-Z\s]/g, '');
    setCardHolder(cleaned);
    updateCardData(cardNumber, cleaned, expiryDate, cvv);
  };

  const updateCardData = (number: string, holder: string, expiry: string, cvvValue: string) => {
    const isValid = validateCard(number, holder, expiry, cvvValue);
    onCardDataChange?.({
      cardNumber: number,
      cardHolder: holder,
      expiryDate: expiry,
      cvv: cvvValue,
      isValid,
    });
  };

  const handleSaveCardChange = (checked: boolean) => {
    setSaveCard(checked);
    onSaveCardChange?.(checked);
  };

  const cardType = getCardType(cardNumber);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Datos de la tarjeta</h3>
        <div className="flex items-center gap-2">
          <SiVisa className="h-8 w-12 text-blue-600" />
          <SiMastercard className="h-8 w-12 text-orange-500" />
          <SiApplepay className="h-8 w-12" />
          <SiGooglepay className="h-8 w-12" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cardNumber">Número de tarjeta</Label>
        <div className="relative">
          <Input
            id="cardNumber"
            type="text"
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChange={(e) => handleCardNumberChange(e.target.value)}
            maxLength={19}
            data-testid="input-card-number"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {cardType === 'visa' && <SiVisa className="h-6 w-6 text-blue-600" />}
            {cardType === 'mastercard' && <SiMastercard className="h-6 w-6 text-orange-500" />}
            {!cardType && <CreditCard className="h-5 w-5 text-muted-foreground" />}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cardHolder">Titular de la tarjeta</Label>
        <Input
          id="cardHolder"
          type="text"
          placeholder="NOMBRE COMO APARECE EN LA TARJETA"
          value={cardHolder}
          onChange={(e) => handleCardHolderChange(e.target.value)}
          data-testid="input-card-holder"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="expiryDate">Fecha de expiración</Label>
          <Input
            id="expiryDate"
            type="text"
            placeholder="MM/AA"
            value={expiryDate}
            onChange={(e) => handleExpiryDateChange(e.target.value)}
            maxLength={5}
            data-testid="input-expiry-date"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cvv">CVV</Label>
          <Input
            id="cvv"
            type="text"
            placeholder="123"
            value={cvv}
            onChange={(e) => handleCvvChange(e.target.value)}
            maxLength={4}
            data-testid="input-cvv"
          />
        </div>
      </div>

      {saveCardEnabled && (
        <div className="flex items-center space-x-2 pt-2">
          <Checkbox
            id="saveCard"
            checked={saveCard}
            onCheckedChange={handleSaveCardChange}
            data-testid="checkbox-save-card"
          />
          <Label
            htmlFor="saveCard"
            className="text-sm font-normal cursor-pointer"
          >
            Guardar esta tarjeta para futuros pagos
          </Label>
        </div>
      )}

      <div className="bg-muted rounded-lg p-3 text-xs text-muted-foreground">
        <p>🔒 Tu información está protegida con encriptación de nivel bancario</p>
      </div>
    </div>
  );
}
