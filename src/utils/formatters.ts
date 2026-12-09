const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns today's YYYY-MM-DD date string in Asia/Kolkata timezone.
 */
export function getTodayIstDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Formats a YYYY-MM-DD date string for display (e.g. "09 Dec 2026").
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  const [, y, m, d] = match;
  const utcDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0));
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(utcDate);
}

/**
 * Formats an ISO timestamp in Asia/Kolkata time (e.g. "09 Dec 2026, 11:59 PM").
 */
export function formatIstDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Formats an integer paise value using Indian numbering format (e.g., ₹1,598 or ₹1,598.50).
 */
export function formatCurrencyFromPaise(
  paise: number,
  symbol: string = '₹',
  forceDecimals: boolean = false
): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  const sign = safePaise < 0 ? '-' : '';
  const absRupees = Math.abs(safePaise) / 100;
  const hasDecimals = forceDecimals || Math.abs(safePaise) % 100 !== 0;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(absRupees);

  return `${sign}${symbol}${formatted}`;
}

export function formatRupees(amount: number, symbol: string = '₹'): string {
  const paise = Math.round((Number.isFinite(amount) ? amount : 0) * 100);
  return formatCurrencyFromPaise(paise, symbol);
}

/**
 * Sanitizes a filename fragment for safe PDF downloads.
 */
export function sanitizeFilenamePart(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_');
  return cleaned.length > 0 ? cleaned.slice(0, 40) : fallback;
}

export function buildPdfFilename(invoiceNumber: string, customerName: string): string {
  const safeInv = sanitizeFilenamePart(invoiceNumber, 'VV-0001');
  const safeName = sanitizeFilenamePart(customerName, 'WalkIn_Customer');
  return `Vain_Vague_${safeInv}_${safeName}.pdf`;
}
