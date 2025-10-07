import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
/**
export function formatCurrencyCOP(amount: number, decimals: number = 0): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}
*/
export function formatCurrencyCOP(
  amount: number,
  decimals: number = 2,
): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}
/**
export function formatCurrencyInput(value: string): string {
  const normalizedValue = value.replace('.', ',');
  const cleaned = normalizedValue.replace(/[^\d,]/g, '');
  
  if (!cleaned) return '';
  
  let integerPart = '';
  let decimalPart = '';
  
  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    integerPart = parts[0];
    decimalPart = parts[1] || '';
  } else {
    integerPart = cleaned;
  }
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  
  if (decimalPart || cleaned.includes(',')) {
    return `${formattedInteger},${decimalPart.slice(0, 2)}`;
  }
  
  return formattedInteger;
}
*/

export function formatCurrencyInput(value: string): string {
  if (!value) return "";

  // 1) Quedarse solo con dígitos
  let digits = value.replace(/\D/g, "");

  // 2) Quitar ceros a la izquierda (pero dejar 0 si no queda nada)
  digits = digits.replace(/^0+(?=\d)/, "");
  if (!digits) digits = "0";

  // 3) Últimos 2 dígitos son decimales
  const len = digits.length;
  const intRaw = len > 2 ? digits.slice(0, len - 2) : "0";
  const decRaw = len > 2 ? digits.slice(len - 2) : digits.padStart(2, "0");

  // 4) Volver a quitar ceros a la izquierda por seguridad
  const intNoLeading = intRaw.replace(/^0+(?=\d)/, "") || "0";

  // 5) Formatear miles con puntos y unir con coma decimal
  const intFormatted = intNoLeading.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${intFormatted},${decRaw}`;
}

/** 
  export function parseCurrencyInput(value: string): number {
  const numericValue = value.replace(/\./g, '').replace(',', '.');
  return parseFloat(numericValue) || 0;
}
*/
export function parseCurrencyInput(value: string): number {
  if (!value) return 0;
  const numeric = value
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");
  const n = parseFloat(numeric);
  return Number.isFinite(n) ? n : 0;
}
