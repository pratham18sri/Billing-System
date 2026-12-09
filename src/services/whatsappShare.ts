import type { PdfSize, SavedBill } from '../types/billing';
import { formatCurrencyFromPaise, formatDisplayDate } from '../utils/formatters';
import { validateWhatsAppPhone } from '../utils/phone';
import { generateInvoicePdf, triggerBlobDownload } from './pdfGenerator';

export function buildWhatsAppMessage(bill: SavedBill): string {
  const customerName = bill.customerName.trim() || 'Valued Customer';
  const symbol = bill.shopSnapshot.currencySymbol || '₹';
  const invoiceDate = formatDisplayDate(bill.invoiceDate);
  const subtotal = formatCurrencyFromPaise(bill.summary.subtotalPaise, symbol);
  const grandTotal = formatCurrencyFromPaise(bill.summary.grandTotalPaise, symbol);
  const brandName = bill.shopSnapshot.brandName || 'VAIN and VAGUE Clothing';

  const itemLines = bill.summary.lineItems.map((line) => {
    const sizePart = line.size ? ` (${line.size})` : '';
    const lineTotal = formatCurrencyFromPaise(line.netPaise, symbol);
    return `• ${line.name}${sizePart} × ${line.quantity} = ${lineTotal}`;
  });

  const lines: string[] = [
    `Hello ${customerName},`,
    '',
    `Thank you for shopping with *${brandName}*!`,
    '',
    `*Bill Details*`,
    `Bill No: ${bill.invoiceNumber}`,
    `Date: ${invoiceDate}`,
    ...itemLines,
  ];

  if (bill.summary.billDiscountPaise > 0) {
    const disc = formatCurrencyFromPaise(bill.summary.billDiscountPaise, symbol);
    lines.push(`Subtotal: ${subtotal}`);
    lines.push(`Discount: -${disc}`);
  }

  lines.push(`*Total Paid: ${grandTotal}* (${bill.paymentMethod} • Paid)`);
  lines.push('');
  lines.push('Please find your PDF bill attached.');
  lines.push('');
  lines.push(
    `${bill.shopSnapshot.footerLine1 || 'Thank you for shopping with us!'} ${
      bill.shopSnapshot.footerLine2 || 'Stay Stylish. Stay Vain & Vague.'
    }`
  );
  lines.push(brandName);
  lines.push('Jetpur, Gujarat');

  return lines.join('\n');
}

export function buildCustomerWhatsAppUrl(
  countryCode: string,
  customerPhone: string,
  message: string
): { url: string | null; error?: string; normalizedDigits: string } {
  const validation = validateWhatsAppPhone(countryCode, customerPhone);
  if (validation.isEmpty) {
    return {
      url: null,
      normalizedDigits: '',
      error: 'Enter a customer WhatsApp number to open their specific chat.',
    };
  }
  if (!validation.isValid || !validation.normalizedDigits) {
    return {
      url: null,
      normalizedDigits: '',
      error: validation.error || 'Invalid customer phone number.',
    };
  }

  const encoded = encodeURIComponent(message);
  return {
    url: `https://wa.me/${validation.normalizedDigits}?text=${encoded}`,
    normalizedDigits: validation.normalizedDigits,
  };
}

/**
 * Builds a WhatsApp link for fallback sharing: uses the customer's number if provided,
 * or opens WhatsApp's contact picker (`https://wa.me/?text=...`) for walk-in customers.
 */
export function buildWhatsAppFallbackUrl(
  countryCode: string,
  customerPhone: string,
  message: string
): { url: string | null; hasSpecificCustomer: boolean; error?: string } {
  const validation = validateWhatsAppPhone(countryCode, customerPhone);
  if (!validation.isEmpty && !validation.isValid) {
    return {
      url: null,
      hasSpecificCustomer: false,
      error: validation.error || 'Invalid customer phone number.',
    };
  }

  const encoded = encodeURIComponent(message);
  if (!validation.isEmpty && validation.normalizedDigits) {
    return {
      url: `https://wa.me/${validation.normalizedDigits}?text=${encoded}`,
      hasSpecificCustomer: true,
    };
  }

  return {
    url: `https://wa.me/?text=${encoded}`,
    hasSpecificCustomer: false,
  };
}

export function canSharePdfFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File(['%PDF'], 'probe.pdf', { type: 'application/pdf' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export interface WhatsAppShareOutcome {
  mode: 'native-share' | 'cancelled' | 'fallback-downloaded';
  message: string;
  filename: string;
  whatsappUrl: string | null;
  popupBlocked?: boolean;
}

export async function shareBillPdfOnWhatsApp(params: {
  bill: SavedBill;
  pdfSize: PdfSize;
  customLogoDataUrl?: string;
}): Promise<WhatsAppShareOutcome> {
  const { bill, pdfSize, customLogoDataUrl } = params;
  const { blob, file, filename } = await generateInvoicePdf(
    bill,
    pdfSize,
    customLogoDataUrl
  );
  const textMessage = buildWhatsAppMessage(bill);
  const fallbackChat = buildWhatsAppFallbackUrl(
    bill.countryCode,
    bill.customerPhone,
    textMessage
  );

  // Best-effort clipboard copy so the bill + thank-you message is also ready to paste
  // on devices where WhatsApp ignores text when sharing a PDF file via OS share sheet.
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(textMessage).catch(() => {});
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `${bill.shopSnapshot.brandName} - ${bill.invoiceNumber}`,
        text: textMessage,
      });
      return {
        mode: 'native-share',
        filename,
        whatsappUrl: fallbackChat.url,
        message:
          'Share sheet opened with your PDF bill and bill + thank-you message (also copied to clipboard if WhatsApp omits the caption).',
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return {
          mode: 'cancelled',
          filename,
          whatsappUrl: fallbackChat.url,
          message: 'Sharing was cancelled. Your PDF is ready to download or share anytime.',
        };
      }
      // Fall through to download + WhatsApp chat fallback
    }
  }

  // Fallback (Desktop / unsupported browsers): download PDF + open WhatsApp with message
  triggerBlobDownload(blob, filename);

  let popupBlocked = false;
  if (fallbackChat.url) {
    const win = window.open(fallbackChat.url, '_blank', 'noopener,noreferrer');
    if (!win) {
      popupBlocked = true;
    }
  }

  return {
    mode: 'fallback-downloaded',
    filename,
    whatsappUrl: fallbackChat.url,
    popupBlocked,
    message: fallbackChat.url
      ? popupBlocked
        ? `PDF downloaded (${filename}) and message copied. Pop-up was blocked — click "Open Customer Chat in WhatsApp" below to send the bill & thank-you message, then attach the downloaded PDF.`
        : fallbackChat.hasSpecificCustomer
          ? `PDF downloaded (${filename}) and customer WhatsApp chat opened with your bill & thank-you message. Attach the downloaded PDF in the chat.`
          : `PDF downloaded (${filename}) and WhatsApp opened with your bill & thank-you message. Select the customer and attach the downloaded PDF.`
      : `PDF downloaded (${filename}).`,
  };
}
