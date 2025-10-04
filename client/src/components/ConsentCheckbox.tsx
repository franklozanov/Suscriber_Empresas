import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface ConsentCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function ConsentCheckbox({ checked, onCheckedChange }: ConsentCheckboxProps) {
  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id="consent"
        checked={checked}
        onCheckedChange={onCheckedChange}
        data-testid="checkbox-consent"
      />
      <Label
        htmlFor="consent"
        className="text-sm font-normal leading-relaxed cursor-pointer"
      >
        Autorizo el tratamiento de mis datos personales de acuerdo con la{" "}
        <a
          href="/privacy"
          className="text-primary hover:underline"
          data-testid="link-privacy-policy"
        >
          Política de Privacidad
        </a>{" "}
        y la Ley 1581 de 2012 (Habeas Data).
      </Label>
    </div>
  );
}
