import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrencyCOP(amount: number, decimals: number = 0): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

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

export function parseCurrencyInput(value: string): number {
  const numericValue = value.replace(/\./g, '').replace(',', '.');
  return parseFloat(numericValue) || 0;
}
