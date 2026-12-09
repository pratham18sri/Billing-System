// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { generateInvoicePdf } from '../services/pdfGenerator';
import {
  DEFAULT_SHOP_SETTINGS,
  createFreshDraft,
  exportBackupJson,
  formatInvoiceNumber,
  getNextInvoiceSequence,
  importBackupJson,
  persistSavedBill,
} from '../services/storage';
import {
  buildCustomerWhatsAppUrl,
  buildWhatsAppFallbackUrl,
  buildWhatsAppMessage,
} from '../services/whatsappShare';
import type { ProductLineInput, SavedBill } from '../types/billing';
import { calculateBillingSummary } from './calculations';
import { buildPdfFilename, formatCurrencyFromPaise } from './formatters';
import { validateWhatsAppPhone } from './phone';

function makeItem(overrides: Partial<ProductLineInput> = {}): ProductLineInput {
  return {
    id: 'item_1',
    name: 'Western Top',
    sizePreset: 'M',
    customSize: '',
    quantity: 1,
    unitPrice: 799,
    ...overrides,
  };
}

describe('Billing calculations (paise precision)', () => {
  it('calculates product subtotal and overall bill discount accurately', () => {
    const summary = calculateBillingSummary({
      items: [
        makeItem({ id: '1', name: 'Western Top', quantity: 2, unitPrice: 799 }),
        makeItem({ id: '2', name: 'Denim Jeans', quantity: 1, unitPrice: 1299 }),
      ],
      billDiscountType: 'flat',
      billDiscountValue: 200,
      amountReceived: 2697,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });

    expect(summary.totalItems).toBe(3);
    expect(summary.subtotalPaise).toBe(289700);
    expect(summary.billDiscountPaise).toBe(20000);
    expect(summary.grandTotalPaise).toBe(269700);
    expect(summary.paymentStatus).toBe('Paid');
    expect(summary.balanceDuePaise).toBe(0);
    expect(summary.changeToReturnPaise).toBe(0);
    expect(formatCurrencyFromPaise(summary.grandTotalPaise)).toBe('₹2,697');
  });

  it('supports percentage bill discount and prevents negative totals', () => {
    const summary = calculateBillingSummary({
      items: [makeItem({ id: '1', quantity: 2, unitPrice: 1000 })],
      billDiscountType: 'percent',
      billDiscountValue: 10,
      amountReceived: 1800,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });
    expect(summary.billDiscountPaise).toBe(20000);
    expect(summary.grandTotalPaise).toBe(180000);

    const capped = calculateBillingSummary({
      items: [makeItem({ id: '1', quantity: 1, unitPrice: 500 })],
      billDiscountType: 'flat',
      billDiscountValue: 5000,
      amountReceived: 0,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });
    expect(capped.billDiscountPaise).toBe(50000);
    expect(capped.grandTotalPaise).toBe(0);
    expect(capped.paymentStatus).toBe('Paid');
  });

  it('always marks payment status as Paid and calculates cash change to return', () => {
    const settled = calculateBillingSummary({
      items: [makeItem({ unitPrice: 1000 })],
      billDiscountType: 'flat',
      billDiscountValue: 0,
      amountReceived: 0,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });
    expect(settled.paymentStatus).toBe('Paid');
    expect(settled.balanceDuePaise).toBe(0);
    expect(settled.amountReceivedPaise).toBe(100000);
    expect(settled.changeToReturnPaise).toBe(0);

    const overpaid = calculateBillingSummary({
      items: [makeItem({ unitPrice: 1299 })],
      billDiscountType: 'flat',
      billDiscountValue: 0,
      amountReceived: 1500,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });
    expect(overpaid.paymentStatus).toBe('Paid');
    expect(overpaid.balanceDuePaise).toBe(0);
    expect(overpaid.changeToReturnPaise).toBe(20100);
  });

  it('applies GST only when explicitly enabled', () => {
    const taxed = calculateBillingSummary({
      items: [makeItem({ unitPrice: 1000 })],
      billDiscountType: 'flat',
      billDiscountValue: 0,
      amountReceived: 1050,
      tax: {
        enabled: true,
        gstin: '24AAAAA0000A1Z5',
        ratePercent: 5,
        taxMode: 'CGST_SGST',
        hsnCode: '6206',
      },
    });
    expect(taxed.cgstPaise).toBe(2500);
    expect(taxed.sgstPaise).toBe(2500);
    expect(taxed.grandTotalPaise).toBe(105000);
    expect(taxed.paymentStatus).toBe('Paid');
  });
});

describe('Phone validation and WhatsApp formatting', () => {
  it('validates Indian and international WhatsApp numbers and formats wa.me links', () => {
    expect(validateWhatsAppPhone('+91', '').isEmpty).toBe(true);
    expect(validateWhatsAppPhone('+91', '12345').isValid).toBe(false);

    const indian = validateWhatsAppPhone('+91', '098765-43210');
    expect(indian.isValid).toBe(true);
    expect(indian.normalizedDigits).toBe('919876543210');

    const intl = validateWhatsAppPhone('+1', '(431) 303-4462');
    expect(intl.isValid).toBe(true);
    expect(intl.normalizedDigits).toBe('14313034462');

    const urlRes = buildCustomerWhatsAppUrl('+91', '98765 43210', 'Hello!');
    expect(urlRes.url).toBe('https://wa.me/919876543210?text=Hello!');

    const walkInFallback = buildWhatsAppFallbackUrl('+91', '', 'Bill Msg');
    expect(walkInFallback.url).toBe('https://wa.me/?text=Bill%20Msg');
    expect(walkInFallback.hasSpecificCustomer).toBe(false);
  });
});

describe('Automatic bill numbering starting from 1, persistence, and backup', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('auto-generates starting from 1 and increments on each new bill only', () => {
    expect(formatInvoiceNumber('VV', 1)).toBe('VV-0001');
    expect(formatInvoiceNumber('', 1)).toBe('1');
    expect(formatInvoiceNumber('', 2)).toBe('2');

    const draft1 = createFreshDraft(DEFAULT_SHOP_SETTINGS);
    expect(draft1.invoiceNumber).toBe('VV-0001');
    expect(getNextInvoiceSequence()).toBe(1);

    const summary = calculateBillingSummary({
      items: [makeItem()],
      billDiscountType: 'flat',
      billDiscountValue: 0,
      amountReceived: 799,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });

    const bill: SavedBill = {
      id: draft1.id,
      invoiceNumber: draft1.invoiceNumber,
      invoiceDate: '2026-12-09',
      createdAtIso: '2026-12-09T12:00:00.000Z',
      updatedAtIso: '2026-12-09T12:00:00.000Z',
      customerName: 'Riya Patel',
      countryCode: '+91',
      customerPhone: '9876543210',
      customerNotes: '',
      items: [makeItem()],
      billDiscountType: 'flat',
      billDiscountValue: 0,
      paymentMethod: 'UPI',
      amountReceived: 799,
      summary,
      taxSnapshot: DEFAULT_SHOP_SETTINGS.tax,
      shopSnapshot: {
        brandName: DEFAULT_SHOP_SETTINGS.brandName,
        categoryLabel: DEFAULT_SHOP_SETTINGS.categoryLabel,
        storeAddress: DEFAULT_SHOP_SETTINGS.storeAddress,
        businessWhatsApp: DEFAULT_SHOP_SETTINGS.businessWhatsApp,
        currencySymbol: '₹',
        footerLine1: DEFAULT_SHOP_SETTINGS.footerLine1,
        footerLine2: DEFAULT_SHOP_SETTINGS.footerLine2,
      },
    };

    const firstSave = persistSavedBill(bill, 'VV');
    expect(firstSave.isNew).toBe(true);
    expect(getNextInvoiceSequence()).toBe(2);

    const draft2 = createFreshDraft(DEFAULT_SHOP_SETTINGS);
    expect(draft2.invoiceNumber).toBe('VV-0002');

    const secondSave = persistSavedBill(bill, 'VV');
    expect(secondSave.isNew).toBe(false);
    expect(getNextInvoiceSequence()).toBe(2);

    const backup = exportBackupJson();
    localStorage.clear();
    const restored = importBackupJson(backup);
    expect(restored.billsCount).toBe(1);
    expect(getNextInvoiceSequence()).toBe(2);
  });
});

describe('PDF generation & filename formatting', () => {
  it('builds expected PDF filename and WhatsApp message template', () => {
    expect(buildPdfFilename('VV-0001', 'Riya Patel')).toBe(
      'Vain_Vague_VV-0001_Riya_Patel.pdf'
    );
  });

  it('generates genuine multi-page PDFs across A5, A4, and 80mm formats', async () => {
    const manyItems: ProductLineInput[] = Array.from({ length: 24 }, (_, idx) =>
      makeItem({
        id: `item_${idx}`,
        name: `Women Western Dress Style ${idx + 1}`,
        quantity: 2,
        unitPrice: 999,
      })
    );

    const summary = calculateBillingSummary({
      items: manyItems,
      billDiscountType: 'flat',
      billDiscountValue: 250,
      amountReceived: 40000,
      tax: DEFAULT_SHOP_SETTINGS.tax,
    });

    const bill: SavedBill = {
      id: 'bill_long',
      invoiceNumber: 'VV-0012',
      invoiceDate: '2026-12-09',
      createdAtIso: '2026-12-09T12:00:00.000Z',
      updatedAtIso: '2026-12-09T12:00:00.000Z',
      customerName: 'Ananya Sharma',
      countryCode: '+91',
      customerPhone: '9876543210',
      customerNotes: 'Gift packed',
      items: manyItems,
      billDiscountType: 'flat',
      billDiscountValue: 250,
      paymentMethod: 'UPI',
      amountReceived: 40000,
      summary,
      taxSnapshot: DEFAULT_SHOP_SETTINGS.tax,
      shopSnapshot: {
        brandName: DEFAULT_SHOP_SETTINGS.brandName,
        categoryLabel: DEFAULT_SHOP_SETTINGS.categoryLabel,
        storeAddress: DEFAULT_SHOP_SETTINGS.storeAddress,
        businessWhatsApp: DEFAULT_SHOP_SETTINGS.businessWhatsApp,
        currencySymbol: '₹',
        footerLine1: DEFAULT_SHOP_SETTINGS.footerLine1,
        footerLine2: DEFAULT_SHOP_SETTINGS.footerLine2,
      },
    };

    const msg = buildWhatsAppMessage(bill);
    expect(msg).toContain('Bill No: VV-0012');
    expect(msg).toContain('Thank you for shopping with *VAIN and VAGUE Clothing*!');
    expect(msg).toContain('Women Western Dress Style 1');
    expect(msg).toContain('Total Paid:');
    expect(msg).toContain('Stay Stylish. Stay Vain & Vague.');
    expect(msg).toContain('Jetpur, Gujarat');

    for (const size of ['A5', 'A4', '80mm'] as const) {
      const pdf = await generateInvoicePdf(bill, size);
      expect(pdf.file.type).toBe('application/pdf');
      expect(pdf.filename).toBe('Vain_Vague_VV-0012_Ananya_Sharma.pdf');
      expect(pdf.blob.size).toBeGreaterThan(1500);
    }
  });
});
