export type DiscountType = 'flat' | 'percent';

export type PaymentMethod =
  | 'Cash'
  | 'UPI'
  | 'Debit/Credit Card'
  | 'Online Transfer'
  | 'Split Payment';

export type PaymentStatus = 'Paid' | 'Partially Paid' | 'Unpaid';

export type PdfSize = 'A5' | 'A4' | '80mm';

export type ProductSizePreset =
  | 'XS'
  | 'S'
  | 'M'
  | 'L'
  | 'XL'
  | 'XXL'
  | 'Free Size'
  | 'Custom';

export const PRODUCT_CATEGORIES = [
  'Western Top',
  'T-Shirt',
  'Crop Top',
  'Jeans',
  'Denim',
  'One Piece',
  'Western Dress',
  'Co-ord Set',
  'Shirt',
  'Skirt',
  'Shorts',
  'Trousers',
  'Jacket',
  'Other',
] as const;

export const PRODUCT_SIZE_OPTIONS: readonly ProductSizePreset[] = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'Free Size',
  'Custom',
] as const;

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'Cash',
  'UPI',
  'Debit/Credit Card',
  'Online Transfer',
  'Split Payment',
] as const;

export interface ProductLineInput {
  id: string;
  name: string;
  sizePreset: ProductSizePreset;
  customSize: string;
  quantity: number;
  unitPrice: number;
}

export interface CalculatedProductLine {
  id: string;
  name: string;
  size: string;
  quantity: number;
  unitPricePaise: number;
  netPaise: number;
}

export interface TaxSettings {
  enabled: boolean;
  gstin: string;
  ratePercent: number;
  taxMode: 'CGST_SGST' | 'IGST';
  hsnCode: string;
}

export interface ShopSettings {
  brandName: string;
  categoryLabel: string;
  storeAddress: string;
  businessWhatsApp: string;
  invoicePrefix: string;
  currencyCode: 'INR';
  currencySymbol: '₹';
  defaultPdfSize: PdfSize;
  footerLine1: string;
  footerLine2: string;
  customLogoDataUrl: string;
  tax: TaxSettings;
}

export interface BillingSummaryResult {
  totalItems: number;
  lineItems: CalculatedProductLine[];
  subtotalPaise: number;
  billDiscountPaise: number;
  taxableAmountPaise: number;
  taxAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  grandTotalPaise: number;
  amountReceivedPaise: number;
  balanceDuePaise: number;
  changeToReturnPaise: number;
  paymentStatus: PaymentStatus;
}

export interface InvoiceDraft {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  countryCode: string;
  customerPhone: string;
  customerNotes: string;
  items: ProductLineInput[];
  billDiscountType: DiscountType;
  billDiscountValue: number;
  paymentMethod: PaymentMethod;
  amountReceived: number;
  autoSyncFullPayment: boolean;
}

export interface SavedBill {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  createdAtIso: string;
  updatedAtIso: string;
  customerName: string;
  countryCode: string;
  customerPhone: string;
  customerNotes: string;
  items: ProductLineInput[];
  billDiscountType: DiscountType;
  billDiscountValue: number;
  paymentMethod: PaymentMethod;
  amountReceived: number;
  summary: BillingSummaryResult;
  taxSnapshot: TaxSettings;
  shopSnapshot: {
    brandName: string;
    categoryLabel: string;
    storeAddress: string;
    businessWhatsApp: string;
    currencySymbol: string;
    footerLine1: string;
    footerLine2: string;
  };
}

export interface RecentProduct {
  name: string;
  sizePreset: ProductSizePreset;
  customSize: string;
  lastPrice: number;
  useCount: number;
  lastUsedIso: string;
}

export type HistoryDateFilter = 'today' | 'yesterday' | 'week' | 'month' | 'all';

export interface BackupPayload {
  app: 'vain-and-vague-billing';
  version: 1;
  exportedAtIso: string;
  settings: ShopSettings;
  nextInvoiceSequence: number;
  bills: SavedBill[];
  recentProducts: RecentProduct[];
}
