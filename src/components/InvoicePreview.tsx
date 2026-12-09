import React from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Plus,
  Share2,
  X,
} from 'lucide-react';
import type { PdfSize, SavedBill } from '../types/billing';
import {
  formatCurrencyFromPaise,
  formatDisplayDate,
  formatIstDateTime,
} from '../utils/formatters';
import { validateWhatsAppPhone } from '../utils/phone';

interface InvoicePreviewProps {
  bill: SavedBill;
  logoSrc: string;
  pdfSize: PdfSize;
  isGeneratingPdf: boolean;
  isSaved: boolean;
  shareNotice: {
    message: string;
    whatsappUrl: string | null;
    mode: 'native-share' | 'cancelled' | 'fallback-downloaded';
  } | null;
  onChangePdfSize: (size: PdfSize) => void;
  onClose: () => void;
  onSaveAndFinalize: () => void;
  onDownloadPdf: () => void;
  onShareWhatsApp: () => void;
  onOpenCustomerChat: () => void;
  onCopyMessage: () => void;
  onCreateNewBill: () => void;
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  bill,
  logoSrc,
  pdfSize,
  isGeneratingPdf,
  isSaved,
  shareNotice,
  onChangePdfSize,
  onClose,
  onSaveAndFinalize,
  onDownloadPdf,
  onShareWhatsApp,
  onOpenCustomerChat,
  onCopyMessage,
  onCreateNewBill,
}) => {
  const symbol = bill.shopSnapshot.currencySymbol || '₹';
  const phoneValidation = validateWhatsAppPhone(bill.countryCode, bill.customerPhone);
  const headingLabel =
    bill.taxSnapshot.enabled && bill.taxSnapshot.gstin.trim()
      ? 'TAX INVOICE'
      : 'RETAIL BILL / RECEIPT';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-preview-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242021]/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[95dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#E7DFD7] bg-[#F8F5F1] shadow-2xl sm:rounded-3xl">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E7DFD7] bg-white px-4 py-3 sm:px-6">
          <div>
            <h2
              id="invoice-preview-title"
              className="font-brand text-xl font-semibold text-[#3E131D]"
            >
              Receipt Preview — {bill.invoiceNumber}
            </h2>
            <p className="text-xs text-[#756B69]">
              {isSaved ? 'Saved in Bill History' : 'Preview — save to finalize bill'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Receipt PDF Format"
              value={pdfSize}
              onChange={(e) => onChangePdfSize(e.target.value as PdfSize)}
              className="h-9 rounded-lg border border-[#DDD4CC] bg-[#FAF8F6] px-2 text-xs font-semibold text-[#3E131D] focus:border-[#8C5B66] focus:outline-none"
            >
              <option value="A5">A5 Portrait</option>
              <option value="A4">A4 Portrait</option>
              <option value="80mm">80mm Thermal</option>
            </select>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D8CE] bg-white text-[#544C4A] transition hover:bg-[#F8F5F1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Boutique Receipt Sheet */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          {shareNotice && (
            <div
              className={`mb-4 rounded-2xl border p-3.5 text-xs sm:text-sm ${
                shareNotice.mode === 'cancelled'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                  : 'border-[#E2D8CE] bg-white text-[#3E131D]'
              }`}
            >
              <p className="font-medium">{shareNotice.message}</p>
              {shareNotice.whatsappUrl && (
                <a
                  href={shareNotice.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Open WhatsApp with Bill Message
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {/* White Paper Receipt Preview */}
          <div
            className={`mx-auto rounded-xl border border-[#E7DFD7] bg-white p-4 shadow-2xs sm:p-6 ${
              pdfSize === '80mm' ? 'max-w-[320px]' : 'max-w-full'
            }`}
          >
            <div className="border-t-2 border-[#C4A484] pt-4 text-center">
              <img
                src={logoSrc || '/logo.png'}
                alt={bill.shopSnapshot.brandName}
                className="mx-auto mb-2.5 h-20 w-auto max-w-[200px] object-contain"
              />
              <h3 className="font-brand text-lg font-bold text-[#3E131D]">
                {bill.shopSnapshot.brandName}
              </h3>
              <p className="mx-auto mt-0.5 max-w-md text-[11px] leading-relaxed text-[#756B69]">
                {bill.shopSnapshot.storeAddress}
              </p>
              <p className="mt-0.5 text-[11px] text-[#756B69]">
                WhatsApp: {bill.shopSnapshot.businessWhatsApp}
              </p>
              {bill.taxSnapshot.enabled && bill.taxSnapshot.gstin.trim() && (
                <p className="mt-0.5 text-[11px] font-semibold text-[#242021]">
                  GSTIN: {bill.taxSnapshot.gstin.trim().toUpperCase()}
                </p>
              )}
            </div>

            <div className="my-3 border-y border-[#ECE4DC] py-1.5 text-center">
              <span className="text-xs font-bold tracking-widest text-[#3E131D]">
                {headingLabel}
              </span>
            </div>

            {/* Meta Box */}
            <div className="mb-4 grid grid-cols-1 gap-2 rounded-xl border border-[#ECE4DC] bg-[#FAF8F6] p-3 text-xs sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9E8878]">
                  Billed To
                </p>
                <p className="font-semibold text-[#242021]">
                  {bill.customerName.trim() || 'Walk-in Customer'}
                </p>
                {phoneValidation.displayFormatted && (
                  <p className="text-[#544C4A]">
                    Mobile: {phoneValidation.displayFormatted}
                  </p>
                )}
                {bill.customerNotes.trim() && (
                  <p className="mt-1 text-[11px] text-[#756B69]">
                    Note: {bill.customerNotes.trim()}
                  </p>
                )}
              </div>

              <div className="sm:text-right">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9E8878]">
                  Bill Details
                </p>
                <p className="font-bold text-[#3E131D]">{bill.invoiceNumber}</p>
                <p className="text-[#756B69]">
                  {formatIstDateTime(bill.createdAtIso) ||
                    formatDisplayDate(bill.invoiceDate)}
                </p>
              </div>
            </div>

            {/* Products Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y border-[#E2D8CE] bg-[#FAF8F6] text-[#3E131D]">
                    <th className="px-2 py-2 font-semibold">#</th>
                    <th className="px-2 py-2 font-semibold">Product &amp; Size</th>
                    <th className="px-2 py-2 text-center font-semibold">Qty</th>
                    <th className="px-2 py-2 text-right font-semibold">Cost</th>
                    <th className="px-2 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.summary.lineItems.map((line, i) => (
                    <tr
                      key={line.id}
                      className="border-b border-[#EFE8E0] odd:bg-white even:bg-[#FCFAF8]"
                    >
                      <td className="px-2 py-2 text-[#756B69]">{i + 1}</td>
                      <td className="px-2 py-2">
                        <div className="font-medium text-[#242021]">{line.name}</div>
                        {line.size && (
                          <div className="text-[10px] text-[#756B69]">
                            Size: {line.size}
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2 text-center">{line.quantity}</td>
                      <td className="px-2 py-2 text-right">
                        {formatCurrencyFromPaise(line.unitPricePaise, symbol)}
                      </td>
                      <td className="px-2 py-2 text-right font-semibold text-[#242021]">
                        {formatCurrencyFromPaise(line.netPaise, symbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary & Payment */}
            <div className="mt-4 flex flex-col items-end space-y-1.5 text-xs">
              <div className="flex w-full max-w-xs justify-between text-[#756B69]">
                <span>Items ({bill.summary.totalItems}) Subtotal</span>
                <span>{formatCurrencyFromPaise(bill.summary.subtotalPaise, symbol)}</span>
              </div>
              {bill.summary.billDiscountPaise > 0 && (
                <div className="flex w-full max-w-xs justify-between text-[#5C1827]">
                  <span>Discount</span>
                  <span>
                    -{formatCurrencyFromPaise(bill.summary.billDiscountPaise, symbol)}
                  </span>
                </div>
              )}
              {bill.taxSnapshot.enabled && bill.summary.taxAmountPaise > 0 && (
                <>
                  {bill.taxSnapshot.taxMode === 'CGST_SGST' ? (
                    <>
                      <div className="flex w-full max-w-xs justify-between text-[#756B69]">
                        <span>CGST ({bill.taxSnapshot.ratePercent / 2}%)</span>
                        <span>
                          {formatCurrencyFromPaise(bill.summary.cgstPaise, symbol)}
                        </span>
                      </div>
                      <div className="flex w-full max-w-xs justify-between text-[#756B69]">
                        <span>SGST ({bill.taxSnapshot.ratePercent / 2}%)</span>
                        <span>
                          {formatCurrencyFromPaise(bill.summary.sgstPaise, symbol)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex w-full max-w-xs justify-between text-[#756B69]">
                      <span>IGST ({bill.taxSnapshot.ratePercent}%)</span>
                      <span>
                        {formatCurrencyFromPaise(bill.summary.igstPaise, symbol)}
                      </span>
                    </div>
                  )}
                </>
              )}

              <div className="mt-1 flex w-full max-w-xs items-center justify-between rounded-lg border border-[#E2D8CE] bg-[#FAF8F6] px-3 py-2 text-sm font-bold text-[#3E131D]">
                <span>Grand Total</span>
                <span>
                  {formatCurrencyFromPaise(bill.summary.grandTotalPaise, symbol)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-1 border-t border-[#EFE8E0] pt-3 text-xs">
              <div className="flex justify-between text-[#756B69]">
                <span>Payment Method</span>
                <span className="font-medium text-[#242021]">{bill.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-[#756B69]">
                <span>Payment Status</span>
                <span className="font-semibold text-[#3E131D]">
                  {bill.summary.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between text-[#756B69]">
                <span>Amount Paid</span>
                <span>
                  {formatCurrencyFromPaise(bill.summary.amountReceivedPaise, symbol)}
                </span>
              </div>
              {bill.summary.balanceDuePaise > 0 && (
                <div className="flex justify-between font-semibold text-[#5C1827]">
                  <span>Balance Due</span>
                  <span>
                    {formatCurrencyFromPaise(bill.summary.balanceDuePaise, symbol)}
                  </span>
                </div>
              )}
              {bill.summary.changeToReturnPaise > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Change to Return</span>
                  <span>
                    {formatCurrencyFromPaise(bill.summary.changeToReturnPaise, symbol)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 border-t border-[#ECE4DC] pt-3 text-center">
              <p className="text-xs font-semibold text-[#3E131D]">
                {bill.shopSnapshot.footerLine1}
              </p>
              <p className="font-brand mt-0.5 text-sm font-semibold text-[#9E8878]">
                {bill.shopSnapshot.footerLine2}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Footer Action Buttons */}
        <div className="border-t border-[#E7DFD7] bg-white px-4 py-3 safe-bottom sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {!isSaved ? (
              <button
                type="button"
                onClick={onSaveAndFinalize}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-[#F5F0EB] px-4 text-xs font-semibold text-[#3E131D] transition hover:bg-[#EDE5DD] sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 text-[#5C1827]" />
                Save &amp; Finalize Bill
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNewBill}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-[#FAF8F6] px-3.5 text-xs font-semibold text-[#3E131D] transition hover:bg-white"
              >
                <Plus className="h-4 w-4 text-[#5C1827]" />
                Create New Bill
              </button>
            )}

            <button
              type="button"
              onClick={onShareWhatsApp}
              disabled={isGeneratingPdf}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4E1522] px-4 text-xs font-semibold text-white transition hover:bg-[#3E131D] disabled:opacity-60 sm:text-sm"
            >
              <Share2 className="h-4 w-4 text-[#DFC4AE]" />
              {isGeneratingPdf ? 'Preparing PDF...' : 'Send Bill on WhatsApp'}
            </button>

            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={isGeneratingPdf}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-3 text-xs font-semibold text-[#544C4A] transition hover:bg-[#FAF8F6] disabled:opacity-60"
            >
              <Download className="h-4 w-4 text-[#756B69]" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              onClick={onOpenCustomerChat}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-3 text-xs font-semibold text-[#544C4A] transition hover:bg-[#FAF8F6]"
            >
              <MessageCircle className="h-4 w-4 text-emerald-700/80" />
              <span>Open Customer Chat</span>
            </button>

            <button
              type="button"
              onClick={onCopyMessage}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-3 text-xs font-semibold text-[#544C4A] transition hover:bg-[#FAF8F6]"
            >
              <Copy className="h-4 w-4 text-[#9E8878]" />
              <span>Copy Bill Message</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
