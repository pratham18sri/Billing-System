import type {
  BackupPayload,
  InvoiceDraft,
  ProductLineInput,
  RecentProduct,
  SavedBill,
  ShopSettings,
} from '../types/billing';
import { getTodayIstDateString } from '../utils/formatters';

const KEYS = {
  SETTINGS: 'vv_billing_settings_v1',
  BILLS: 'vv_billing_history_v1',
  SEQUENCE: 'vv_billing_next_seq_v1',
  DRAFT: 'vv_billing_active_draft_v1',
  RECENT_PRODUCTS: 'vv_billing_recent_products_v1',
} as const;

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  brandName: 'VAIN and VAGUE Clothing',
  categoryLabel: "Women's Western Wear",
  storeAddress:
    '2nd Floor, Amarnagar Road, Opposite Neel Kamal, Jetpur, Gujarat – 360370',
  businessWhatsApp: '+1 (431) 303-4462',
  invoicePrefix: 'VV',
  currencyCode: 'INR',
  currencySymbol: '₹',
  defaultPdfSize: 'A5',
  footerLine1: 'Thank you for shopping with us!',
  footerLine2: 'Stay Stylish. Stay Vain & Vague.',
  customLogoDataUrl: '',
  tax: {
    enabled: false,
    gstin: '',
    ratePercent: 5,
    taxMode: 'CGST_SGST',
    hsnCode: '',
  },
};

export function createId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyProductLine(): ProductLineInput {
  return {
    id: createId('item'),
    name: '',
    sizePreset: 'M',
    customSize: '',
    quantity: 1,
    unitPrice: 0,
  };
}

export function formatInvoiceNumber(prefix: string, sequence: number): string {
  const cleanPrefix = (prefix ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const safeSeq = Math.max(1, Math.floor(sequence));
  if (!cleanPrefix) {
    return String(safeSeq);
  }
  return `${cleanPrefix}-${String(safeSeq).padStart(4, '0')}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSettings(): ShopSettings {
  const stored = safeReadJson<Partial<ShopSettings>>(KEYS.SETTINGS, {});
  return {
    ...DEFAULT_SHOP_SETTINGS,
    ...stored,
    tax: {
      ...DEFAULT_SHOP_SETTINGS.tax,
      ...(stored.tax ?? {}),
    },
  };
}

export function saveSettings(settings: ShopSettings): void {
  safeWriteJson(KEYS.SETTINGS, settings);
}

export function loadBills(): SavedBill[] {
  const bills = safeReadJson<SavedBill[]>(KEYS.BILLS, []);
  if (!Array.isArray(bills)) return [];
  return bills.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export function saveBills(bills: SavedBill[]): void {
  safeWriteJson(KEYS.BILLS, bills);
}

function extractSequenceFromInvoiceNumber(invoiceNumber: string): number {
  const trimmed = invoiceNumber.trim();
  const dashMatch = /-(\d+)$/.exec(trimmed);
  if (dashMatch) {
    return Number.parseInt(dashMatch[1], 10) || 0;
  }
  const plainMatch = /^(\d+)$/.exec(trimmed);
  return plainMatch ? Number.parseInt(plainMatch[1], 10) || 0 : 0;
}

export function getNextInvoiceSequence(): number {
  const stored = safeReadJson<number>(KEYS.SEQUENCE, 1);
  const bills = loadBills();
  const maxExisting = bills.reduce(
    (max, b) => Math.max(max, extractSequenceFromInvoiceNumber(b.invoiceNumber)),
    0
  );
  return Math.max(1, typeof stored === 'number' ? stored : 1, maxExisting + 1);
}

export function setNextInvoiceSequence(seq: number): void {
  safeWriteJson(KEYS.SEQUENCE, Math.max(1, Math.floor(seq)));
}

export function createFreshDraft(settings: ShopSettings): InvoiceDraft {
  const nextSeq = getNextInvoiceSequence();
  return {
    id: createId('bill'),
    invoiceNumber: formatInvoiceNumber(settings.invoicePrefix, nextSeq),
    invoiceDate: getTodayIstDateString(),
    customerName: '',
    countryCode: '+91',
    customerPhone: '',
    customerNotes: '',
    items: [createEmptyProductLine()],
    billDiscountType: 'flat',
    billDiscountValue: 0,
    paymentMethod: 'UPI',
    amountReceived: 0,
    autoSyncFullPayment: true,
  };
}

export function loadActiveDraft(): InvoiceDraft | null {
  const draft = safeReadJson<InvoiceDraft | null>(KEYS.DRAFT, null);
  if (!draft || !Array.isArray(draft.items) || draft.items.length === 0) {
    return null;
  }
  return draft;
}

export function saveActiveDraft(draft: InvoiceDraft): void {
  safeWriteJson(KEYS.DRAFT, draft);
}

export function clearActiveDraft(): void {
  localStorage.removeItem(KEYS.DRAFT);
}

export function hasUnsavedDraftContent(draft: InvoiceDraft): boolean {
  if (
    draft.customerName.trim() !== '' ||
    draft.customerPhone.trim() !== '' ||
    draft.customerNotes.trim() !== '' ||
    draft.billDiscountValue > 0
  ) {
    return true;
  }
  return draft.items.some(
    (item) =>
      item.name.trim() !== '' || item.unitPrice > 0 || item.quantity !== 1
  );
}

/**
 * Persists a bill in LocalStorage.
 * Increments the invoice sequence ONLY when creating a brand-new saved bill.
 */
export function persistSavedBill(
  bill: SavedBill,
  invoicePrefix: string
): { bills: SavedBill[]; bill: SavedBill; isNew: boolean } {
  const currentBills = loadBills();
  const existingIndex = currentBills.findIndex((b) => b.id === bill.id);

  if (existingIndex >= 0) {
    const updatedBills = [...currentBills];
    updatedBills[existingIndex] = {
      ...bill,
      createdAtIso: currentBills[existingIndex].createdAtIso,
      updatedAtIso: new Date().toISOString(),
    };
    saveBills(updatedBills);
    return { bills: updatedBills, bill: updatedBills[existingIndex], isNew: false };
  }

  let finalInvoiceNumber = bill.invoiceNumber;
  const duplicateNumber = currentBills.some(
    (b) => b.invoiceNumber.toLowerCase() === finalInvoiceNumber.toLowerCase()
  );
  if (duplicateNumber) {
    const seq = getNextInvoiceSequence();
    finalInvoiceNumber = formatInvoiceNumber(invoicePrefix, seq);
  }

  const finalBill: SavedBill = {
    ...bill,
    invoiceNumber: finalInvoiceNumber,
  };

  const updatedBills = [finalBill, ...currentBills];
  saveBills(updatedBills);

  const usedSeq = extractSequenceFromInvoiceNumber(finalBill.invoiceNumber);
  const currentNext = getNextInvoiceSequence();
  setNextInvoiceSequence(Math.max(currentNext, usedSeq + 1));

  recordRecentProducts(finalBill.items);

  return { bills: updatedBills, bill: finalBill, isNew: true };
}

export function deleteSavedBill(billId: string): SavedBill[] {
  const next = loadBills().filter((b) => b.id !== billId);
  saveBills(next);
  return next;
}

export function loadRecentProducts(): RecentProduct[] {
  const list = safeReadJson<RecentProduct[]>(KEYS.RECENT_PRODUCTS, []);
  if (!Array.isArray(list)) return [];
  return list.sort((a, b) => b.lastUsedIso.localeCompare(a.lastUsedIso));
}

export function recordRecentProducts(items: ProductLineInput[]): void {
  const existing = loadRecentProducts();
  const map = new Map<string, RecentProduct>();

  for (const prod of existing) {
    map.set(prod.name.trim().toLowerCase(), prod);
  }

  const now = new Date().toISOString();
  for (const item of items) {
    const cleanName = item.name.trim();
    if (!cleanName || item.unitPrice <= 0) continue;
    const key = cleanName.toLowerCase();
    const prev = map.get(key);
    map.set(key, {
      name: cleanName,
      sizePreset: item.sizePreset,
      customSize: item.customSize,
      lastPrice: item.unitPrice,
      useCount: (prev?.useCount ?? 0) + 1,
      lastUsedIso: now,
    });
  }

  const trimmed = Array.from(map.values())
    .sort((a, b) => b.lastUsedIso.localeCompare(a.lastUsedIso))
    .slice(0, 50);

  safeWriteJson(KEYS.RECENT_PRODUCTS, trimmed);
}

export function exportBackupJson(): string {
  const payload: BackupPayload = {
    app: 'vain-and-vague-billing',
    version: 1,
    exportedAtIso: new Date().toISOString(),
    settings: loadSettings(),
    nextInvoiceSequence: getNextInvoiceSequence(),
    bills: loadBills(),
    recentProducts: loadRecentProducts(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupJson(rawJson: string): {
  billsCount: number;
  settings: ShopSettings;
  bills: SavedBill[];
  recentProducts: RecentProduct[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure.');
  }

  const data = parsed as Partial<BackupPayload>;
  if (data.app !== 'vain-and-vague-billing' || !Array.isArray(data.bills)) {
    throw new Error('This JSON file is not a valid VAIN and VAGUE Billing backup.');
  }

  const mergedSettings: ShopSettings = {
    ...DEFAULT_SHOP_SETTINGS,
    ...(data.settings ?? {}),
    tax: {
      ...DEFAULT_SHOP_SETTINGS.tax,
      ...(data.settings?.tax ?? {}),
    },
  };

  const existingBills = loadBills();
  const billMap = new Map<string, SavedBill>();
  for (const b of existingBills) {
    billMap.set(b.id, b);
  }
  for (const b of data.bills) {
    if (b && typeof b.id === 'string' && typeof b.invoiceNumber === 'string' && b.summary) {
      billMap.set(b.id, b);
    }
  }
  const mergedBills = Array.from(billMap.values()).sort((a, b) =>
    b.createdAtIso.localeCompare(a.createdAtIso)
  );

  saveSettings(mergedSettings);
  saveBills(mergedBills);

  const importedSeq =
    typeof data.nextInvoiceSequence === 'number' ? data.nextInvoiceSequence : 1;
  const maxExistingSeq = mergedBills.reduce(
    (max, b) => Math.max(max, extractSequenceFromInvoiceNumber(b.invoiceNumber)),
    0
  );
  setNextInvoiceSequence(Math.max(getNextInvoiceSequence(), importedSeq, maxExistingSeq + 1));

  const existingProducts = loadRecentProducts();
  const prodMap = new Map<string, RecentProduct>();
  for (const p of existingProducts) {
    prodMap.set(p.name.toLowerCase(), p);
  }
  if (Array.isArray(data.recentProducts)) {
    for (const p of data.recentProducts) {
      if (p && typeof p.name === 'string') {
        prodMap.set(p.name.toLowerCase(), p);
      }
    }
  }
  const mergedProducts = Array.from(prodMap.values()).slice(0, 50);
  safeWriteJson(KEYS.RECENT_PRODUCTS, mergedProducts);

  return {
    billsCount: mergedBills.length,
    settings: mergedSettings,
    bills: mergedBills,
    recentProducts: mergedProducts,
  };
}
