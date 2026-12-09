import React from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  MessageCircle,
  Share2,
} from 'lucide-react';
import type {
  BillingSummaryResult,
  DiscountType,
  PdfSize,
  TaxSettings,
} from '../types/billing';
import { formatCurrencyFromPaise } from '../utils/formatters';

interface BillingSummaryProps {
  summary: BillingSummaryResult;
  billDiscountType: DiscountType;
  billDiscountValue: number;
  tax: TaxSettings;
  currencySymbol: string;
  pdfSize: PdfSize;
  isSavingOrGenerating: boolean;
  isSavedInvoice: boolean;
  onChangeBillDiscount: (type: DiscountType, value: number) => void;
  onChangePdfSize: (size: PdfSize) => void;
  onPreviewBill: () => void;
  onSaveBill: () => void;
  onDownloadPdf: () => void;
  onShareWhatsApp: () => void;
  onOpenCustomerChat: () => void;
  onCopyMessage: () => void;
}

export const BillingSummary: React.FC<BillingSummaryProps> = ({
  summary,
  billDiscountType,
  billDiscountValue,
  tax,
  currencySymbol,
  pdfSize,
  isSavingOrGenerating,
  isSavedInvoice,
  onChangeBillDiscount,
  onChangePdfSize,
  onPreviewBill,
  onSaveBill,
  onDownloadPdf,
  onShareWhatsApp,
  onOpenCustomerChat,
  onCopyMessage,
}) => {
  return (
    <aside
      aria-labelledby="billing-summary-heading"
      className="rounded-2xl border border-[#E7DFD7] bg-white p-4 shadow-[0_2px_14px_rgba(36,32,33,0.04)] sm:p-5 lg:sticky lg:top-20"
    >
      <div className="mb-4 flex items-center justify-between border-b border-[#F3EEE8] pb-3">
        <h2
          id="billing-summary-heading"
          className="font-brand text-xl font-semibold tracking-tight text-[#3E131D] sm:text-2xl"
        >
          Billing Summary
        </h2>
        <span className="rounded-full border border-[#E7DFD7] bg-[#FAF8F6] px-2.5 py-1 text-xs font-medium text-[#544C4A]">
          {summary.totalItems} {summary.totalItems === 1 ? 'Item' : 'Items'}
        </span>
      </div>

      {/* Bill Discount */}
      <div className="mb-4 rounded-xl border border-[#EDE6DF] bg-[#FAF8F6] p-3">
        <label
          htmlFor="bill-discount-input"
          className="mb-1.5 block text-xs font-medium text-[#544C4A]"
        >
          Bill Discount <span className="text-[#9A8F8C]">(Optional)</span>
        </label>
        <div className="flex h-10 overflow-hidden rounded-xl border border-[#DDD4CC] bg-white focus-within:border-[#8C5B66] focus-within:ring-2 focus-within:ring-[#8C5B66]/12">
          <div className="flex shrink-0 border-r border-[#E7DFD7] bg-[#FAF8F6]">
            <button
              type="button"
              onClick={() => onChangeBillDiscount('flat', billDiscountValue)}
              className={`px-3 text-xs font-semibold transition ${
                billDiscountType === 'flat'
                  ? 'bg-[#EAE1D9] text-[#3E131D]'
                  : 'text-[#756B69] hover:text-[#3E131D]'
              }`}
            >
              {currencySymbol}
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBillDiscount('percent', Math.min(100, billDiscountValue))
              }
              className={`px-3 text-xs font-semibold transition ${
                billDiscountType === 'percent'
                  ? 'bg-[#EAE1D9] text-[#3E131D]'
                  : 'text-[#756B69] hover:text-[#3E131D]'
              }`}
            >
              %
            </button>
          </div>
          <input
            id="bill-discount-input"
            type="number"
            inputMode="decimal"
            min={0}
            max={billDiscountType === 'percent' ? 100 : undefined}
            step="any"
            value={billDiscountValue === 0 ? '' : billDiscountValue}
            onChange={(e) => {
              let val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
              if (!Number.isFinite(val)) val = 0;
              if (billDiscountType === 'percent') val = Math.min(100, val);
              onChangeBillDiscount(billDiscountType, val);
            }}
            placeholder="0"
            className="h-full min-w-0 flex-1 px-3 text-sm font-medium text-[#242021] placeholder:text-[#A89E9B] focus:outline-none"
          />
        </div>
      </div>

      {/* Totals Breakdown */}
      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between text-[#756B69]">
          <dt>Subtotal ({summary.totalItems} items)</dt>
          <dd className="font-medium text-[#242021]">
            {formatCurrencyFromPaise(summary.subtotalPaise, currencySymbol)}
          </dd>
        </div>

        {summary.billDiscountPaise > 0 && (
          <div className="flex items-center justify-between text-[#5C1827]">
            <dt>
              Discount
              {billDiscountType === 'percent' ? ` (${billDiscountValue}%)` : ''}
            </dt>
            <dd className="font-medium">
              -{formatCurrencyFromPaise(summary.billDiscountPaise, currencySymbol)}
            </dd>
          </div>
        )}

        {tax.enabled && summary.taxAmountPaise > 0 && (
          <>
            {tax.taxMode === 'CGST_SGST' ? (
              <>
                <div className="flex items-center justify-between text-[#756B69]">
                  <dt>CGST ({tax.ratePercent / 2}%)</dt>
                  <dd className="font-medium text-[#242021]">
                    {formatCurrencyFromPaise(summary.cgstPaise, currencySymbol)}
                  </dd>
                </div>
                <div className="flex items-center justify-between text-[#756B69]">
                  <dt>SGST ({tax.ratePercent / 2}%)</dt>
                  <dd className="font-medium text-[#242021]">
                    {formatCurrencyFromPaise(summary.sgstPaise, currencySymbol)}
                  </dd>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between text-[#756B69]">
                <dt>IGST ({tax.ratePercent}%)</dt>
                <dd className="font-medium text-[#242021]">
                  {formatCurrencyFromPaise(summary.igstPaise, currencySymbol)}
                </dd>
              </div>
            )}
          </>
        )}

        <div className="my-2 border-t border-[#F0EAE3] pt-3">
          <div className="flex items-baseline justify-between rounded-xl border border-[#E2D8CE] bg-[#FAF8F6] px-3.5 py-2.5">
            <dt className="font-brand text-lg font-semibold text-[#3E131D]">Grand Total</dt>
            <dd className="text-xl font-bold text-[#3E131D]">
              {formatCurrencyFromPaise(summary.grandTotalPaise, currencySymbol)}
            </dd>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#756B69]">
          <dt>Amount Received</dt>
          <dd className="font-semibold text-[#242021]">
            {formatCurrencyFromPaise(summary.amountReceivedPaise, currencySymbol)}
          </dd>
        </div>

        {summary.balanceDuePaise > 0 && (
          <div className="flex items-center justify-between text-xs font-semibold text-[#5C1827]">
            <dt>Balance Due</dt>
            <dd>{formatCurrencyFromPaise(summary.balanceDuePaise, currencySymbol)}</dd>
          </div>
        )}

        {summary.changeToReturnPaise > 0 && (
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
            <dt>Change to Return</dt>
            <dd>{formatCurrencyFromPaise(summary.changeToReturnPaise, currencySymbol)}</dd>
          </div>
        )}
      </dl>

      {/* PDF Size Selector */}
      <div className="mt-4 border-t border-[#F3EEE8] pt-3">
        <span className="mb-1.5 block text-xs font-medium text-[#756B69]">
          Receipt Print Format
        </span>
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E7DFD7] bg-[#FAF8F6] p-1">
          {(['A5', 'A4', '80mm'] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onChangePdfSize(size)}
              className={`h-8 rounded-lg text-xs font-semibold transition ${
                pdfSize === size
                  ? 'border border-[#D5C9BE] bg-white text-[#3E131D] shadow-2xs'
                  : 'text-[#756B69] hover:text-[#3E131D]'
              }`}
            >
              {size === '80mm' ? '80mm POS' : `${size} Portrait`}
            </button>
          ))}
        </div>
      </div>

      {/* Primary Actions — restrained, calm hierarchy */}
      <div className="mt-4 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onPreviewBill}
            disabled={isSavingOrGenerating}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-white px-3 text-xs font-semibold text-[#3E131D] transition hover:bg-[#FAF8F6] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
          >
            <Eye className="h-4 w-4 text-[#756B69]" />
            Preview Bill
          </button>

          <button
            type="button"
            onClick={onSaveBill}
            disabled={isSavingOrGenerating}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-[#F5F0EB] px-3 text-xs font-semibold text-[#3E131D] transition hover:border-[#B8A99D] hover:bg-[#EDE5DD] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4 text-[#5C1827]" />
            {isSavedInvoice ? 'Update Bill' : 'Save Bill'}
          </button>
        </div>

        <button
          type="button"
          onClick={onShareWhatsApp}
          disabled={isSavingOrGenerating}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4E1522] px-4 text-sm font-semibold text-white transition hover:bg-[#3E131D] active:scale-[0.98] disabled:opacity-60"
        >
          <Share2 className="h-4 w-4 text-[#DFC4AE]" />
          {isSavingOrGenerating ? 'Generating PDF...' : 'Send Bill on WhatsApp'}
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isSavingOrGenerating}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E2D8CE] bg-white px-2 text-xs font-medium text-[#544C4A] transition hover:bg-[#FAF8F6] hover:text-[#3E131D] active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-[#756B69]" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomerChat}
            disabled={isSavingOrGenerating}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E2D8CE] bg-white px-2 text-xs font-medium text-[#544C4A] transition hover:bg-[#FAF8F6] hover:text-[#3E131D] active:scale-[0.98] disabled:opacity-60"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-700/80" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={onCopyMessage}
            disabled={isSavingOrGenerating}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#E2D8CE] bg-white px-2 text-xs font-medium text-[#544C4A] transition hover:bg-[#FAF8F6] hover:text-[#3E131D] active:scale-[0.98] disabled:opacity-60"
          >
            <Copy className="h-3.5 w-3.5 text-[#9E8878]" />
            <span>Copy</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
