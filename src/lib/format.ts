export function formatPkr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function getDiscountPercent(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price || compareAt <= 0) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

export function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function buildWhatsAppUrl(rawNumber: string, text?: string): string {
  const digits = rawNumber.replace(/[^0-9]/g, '');
  const base = `https://wa.me/${digits || '923001234567'}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function isValidTrackingNumber(value: string): boolean {
  return /^ZYV-[0-9]{4}-[A-Z0-9]{6}$/i.test(value.trim());
}
