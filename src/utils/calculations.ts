import type {
  BillingSummaryResult,
  CalculatedProductLine,
  DiscountType,
  PaymentStatus,
  ProductLineInput,
  TaxSettings,
} from '../types/billing';

/**
 * Converts a rupee amount into integer paise to prevent floating-point inaccuracies.
 */
export function toPaise(amountInRupees: number): number {
  if (!Number.isFinite(amountInRupees) || amountInRupees <= 0) {
    return 0;
  }
  return Math.round(amountInRupees * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function resolveItemSize(item: ProductLineInput): string {
  if (item.sizePreset === 'Custom') {
    return item.customSize.trim();
  }
  return item.sizePreset;
}

export function calculateDiscountPaise(
  basePaise: number,
  discountType: DiscountType,
  discountValue: number
): number {
  if (basePaise <= 0 || !Number.isFinite(discountValue) || discountValue <= 0) {
    return 0;
  }
  if (discountType === 'flat') {
    return Math.min(basePaise, toPaise(discountValue));
  }
  const pct = clampNumber(discountValue, 0, 100);
  return Math.min(basePaise, Math.round((basePaise * pct) / 100));
}

/**
 * Calculates complete invoice totals in exact integer paise:
 * 1. quantity * unit price per product
 * 2. combined subtotal
 * 3. overall bill discount (flat INR or percentage)
 * 4. optional tax (only if explicitly enabled)
 * 5. final payable amount, balance due / change to return, and payment status
 */
export function calculateBillingSummary(params: {
  items: ProductLineInput[];
  billDiscountType: DiscountType;
  billDiscountValue: number;
  amountReceived: number;
  tax: TaxSettings;
}): BillingSummaryResult {
  const { items, billDiscountType, billDiscountValue, amountReceived, tax } = params;

  const lineItems: CalculatedProductLine[] = items.map((item) => {
    const safeQty = Number.isFinite(item.quantity) ? Math.max(0, Math.floor(item.quantity)) : 0;
    const unitPricePaise = toPaise(item.unitPrice);
    const netPaise = safeQty * unitPricePaise;

    return {
      id: item.id,
      name: item.name.trim(),
      size: resolveItemSize(item),
      quantity: safeQty,
      unitPricePaise,
      netPaise,
    };
  });

  const totalItems = lineItems.reduce((sum, line) => sum + line.quantity, 0);
  const subtotalPaise = lineItems.reduce((sum, line) => sum + line.netPaise, 0);

  const billDiscountPaise = calculateDiscountPaise(
    subtotalPaise,
    billDiscountType,
    billDiscountValue
  );

  const taxableAmountPaise = Math.max(0, subtotalPaise - billDiscountPaise);

  let taxAmountPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (tax.enabled && Number.isFinite(tax.ratePercent) && tax.ratePercent > 0) {
    const rate = clampNumber(tax.ratePercent, 0, 100);
    taxAmountPaise = Math.round((taxableAmountPaise * rate) / 100);
    if (tax.taxMode === 'CGST_SGST') {
      cgstPaise = Math.floor(taxAmountPaise / 2);
      sgstPaise = taxAmountPaise - cgstPaise;
    } else {
      igstPaise = taxAmountPaise;
    }
  }

  const grandTotalPaise = taxableAmountPaise + taxAmountPaise;
  const rawReceivedPaise = toPaise(amountReceived);
  const amountReceivedPaise = Math.max(grandTotalPaise, rawReceivedPaise);
  const paymentStatus: PaymentStatus = 'Paid';
  const balanceDuePaise = 0;
  const changeToReturnPaise = Math.max(0, rawReceivedPaise - grandTotalPaise);

  return {
    totalItems,
    lineItems,
    subtotalPaise,
    billDiscountPaise,
    taxableAmountPaise,
    taxAmountPaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    grandTotalPaise,
    amountReceivedPaise,
    balanceDuePaise,
    changeToReturnPaise,
    paymentStatus,
  };
}
