import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const TIME_DIVISIONS: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { amount: 60, unit: "second" },
  { amount: 60, unit: "minute" },
  { amount: 24, unit: "hour" },
  { amount: 30, unit: "day" },
];

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  let diff = (date.getTime() - Date.now()) / 1000;

  for (const { amount, unit } of TIME_DIVISIONS) {
    if (Math.abs(diff) < amount) {
      return rtf.format(Math.round(diff), unit);
    }
    diff /= amount;
  }

  return date.toLocaleDateString();
}
