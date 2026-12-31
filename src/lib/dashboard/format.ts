const DAY_MS = 86_400_000;

export function relativeTime(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export function fullTime(iso: string): string {
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso))} UTC`;
}

/** How many of the given times fall on each of the last `days` UTC days, oldest first. */
export function perDay(times: string[], days: number, now = Date.now()): number[] {
  const today = Math.floor(now / DAY_MS);
  const counts = Array.from({ length: days }, () => 0);
  for (const time of times) {
    const index = days - 1 - (today - Math.floor(new Date(time).getTime() / DAY_MS));
    if (index >= 0 && index < days) counts[index] += 1;
  }
  return counts;
}

/** A day, from a time as Paddle and our database write it. */
export function onDay(time: string, month: "long" | "short" = "long"): string {
  return new Date(time).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric", timeZone: "UTC" });
}

/** An amount from Paddle, which counts in the smallest coin: cents for dollars, whole yen for yen. Whole amounts have no cents. */
export function money(amount: string | number, currency: string): string {
  const format = new Intl.NumberFormat("en-US", { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" });
  return format.format(Number(amount) / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2));
}
