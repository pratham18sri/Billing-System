import React, { useMemo, useRef, useState } from 'react';
import {
  CopyPlus,
  Download,
  Eye,
  FileDown,
  FileUp,
  Info,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type { HistoryDateFilter, SavedBill } from '../types/billing';
import {
  formatCurrencyFromPaise,
  formatDisplayDate,
  getTodayIstDateString,
} from '../utils/formatters';
import { validateWhatsAppPhone } from '../utils/phone';

interface BillHistoryProps {
  bills: SavedBill[];
  currencySymbol: string;
  onClose: () => void;
  onViewBill: (bill: SavedBill) => void;
  onDownloadBillPdf: (bill: SavedBill) => void;
  onShareBillWhatsApp: (bill: SavedBill) => void;
  onDuplicateBill: (bill: SavedBill) => void;
  onDeleteBill: (bill: SavedBill) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

const DATE_FILTERS: ReadonlyArray<{ id: HistoryDateFilter; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'all', label: 'All Bills' },
];

function getIstOffsetDateString(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 86_400_000);
  return getTodayIstDateString(date);
}

export const BillHistory: React.FC<BillHistoryProps> = ({
  bills,
  currencySymbol,
  onClose,
  onViewBill,
  onDownloadBillPdf,
  onShareBillWhatsApp,
  onDuplicateBill,
  onDeleteBill,
  onExportBackup,
  onImportBackup,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<HistoryDateFilter>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const todayStr = getTodayIstDateString();
  const yesterdayStr = getIstOffsetDateString(1);
  const weekCutoffStr = getIstOffsetDateString(6);
  const monthPrefix = todayStr.slice(0, 7);

  const dailySummary = useMemo(() => {
    const todaysBills = bills.filter((b) => b.invoiceDate === todayStr);
    const totalSalesPaise = todaysBills.reduce(
      (sum, b) => sum + b.summary.grandTotalPaise,
      0
    );
    const receivedPaise = todaysBills.reduce(
      (sum, b) => sum + Math.min(b.summary.grandTotalPaise, b.summary.amountReceivedPaise),
      0
    );
    const pendingPaise = todaysBills.reduce(
      (sum, b) => sum + b.summary.balanceDuePaise,
      0
    );
    return {
      count: todaysBills.length,
      totalSalesPaise,
      receivedPaise,
      pendingPaise,
    };
  }, [bills, todayStr]);

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bills.filter((bill) => {
      if (dateFilter === 'today' && bill.invoiceDate !== todayStr) return false;
      if (dateFilter === 'yesterday' && bill.invoiceDate !== yesterdayStr) return false;
      if (dateFilter === 'week' && bill.invoiceDate < weekCutoffStr) return false;
      if (dateFilter === 'month' && !bill.invoiceDate.startsWith(monthPrefix)) return false;

      if (!q) return true;
      return (
        bill.invoiceNumber.toLowerCase().includes(q) ||
        bill.customerName.toLowerCase().includes(q) ||
        bill.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [bills, dateFilter, monthPrefix, searchQuery, todayStr, weekCutoffStr, yesterdayStr]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-history-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242021]/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#E7DFD7] bg-[#F8F5F1] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFD7] bg-white px-4 py-3.5 sm:px-6">
          <div>
            <h2
              id="bill-history-title"
              className="font-brand text-2xl font-semibold text-[#3E131D]"
            >
              Bill History
            </h2>
            <p className="text-xs text-[#756B69]">
              {bills.length} saved {bills.length === 1 ? 'bill' : 'bills'} on this device
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD4CC] bg-[#FAF8F6] px-3 text-xs font-semibold text-[#3E131D] transition hover:bg-white"
            >
              <FileDown className="h-3.5 w-3.5 text-[#756B69]" />
              <span className="hidden sm:inline">Export Backup</span>
              <span className="sm:hidden">Export</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD4CC] bg-[#FAF8F6] px-3 text-xs font-semibold text-[#3E131D] transition hover:bg-white"
            >
              <FileUp className="h-3.5 w-3.5 text-[#756B69]" />
              <span className="hidden sm:inline">Import Backup</span>
              <span className="sm:hidden">Import</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                  e.target.value = '';
                }
              }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Bill History"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D8CE] bg-white text-[#544C4A] transition hover:bg-[#FAF8F6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Today's Summary */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#E7DFD7] bg-white p-3">
              <p className="text-[11px] font-medium text-[#756B69]">Today&apos;s Bills</p>
              <p className="mt-0.5 text-lg font-bold text-[#3E131D]">{dailySummary.count}</p>
            </div>
            <div className="rounded-2xl border border-[#E7DFD7] bg-white p-3">
              <p className="text-[11px] font-medium text-[#756B69]">Today&apos;s Sales</p>
              <p className="mt-0.5 text-lg font-bold text-[#3E131D]">
                {formatCurrencyFromPaise(dailySummary.totalSalesPaise, currencySymbol)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E7DFD7] bg-white p-3">
              <p className="text-[11px] font-medium text-[#756B69]">Received Today</p>
              <p className="mt-0.5 text-lg font-bold text-emerald-700">
                {formatCurrencyFromPaise(dailySummary.receivedPaise, currencySymbol)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E7DFD7] bg-white p-3">
              <p className="text-[11px] font-medium text-[#756B69]">Pending Today</p>
              <p className="mt-0.5 text-lg font-bold text-amber-700">
                {formatCurrencyFromPaise(dailySummary.pendingPaise, currencySymbol)}
              </p>
            </div>
          </div>

          {/* Search & Date Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E7DFD7] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7988D]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by bill #, customer name, or phone..."
                className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-[#FAF8F6] pl-9 pr-3 text-sm text-[#242021] placeholder:text-[#A89E9B] focus:border-[#8C5B66] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DATE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDateFilter(f.id)}
                  className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition ${
                    dateFilter === f.id
                      ? 'border-[#3E131D] bg-[#F4EEE9] text-[#3E131D]'
                      : 'border-[#E2D8CE] bg-white text-[#544C4A] hover:bg-[#FAF8F6]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Local Storage Notice */}
          <div className="flex items-start gap-2 rounded-xl border border-[#E7DFD7] bg-white/80 px-3.5 py-2.5 text-xs text-[#756B69]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9E8878]" />
            <span>
              Local bill history is stored on this browser/device only and is not automatically
              synchronized across devices. Use <strong>Export Backup</strong> regularly to save a
              JSON copy.
            </span>
          </div>

          {/* Bill Cards */}
          {filteredBills.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D5C9BE] bg-white p-8 text-center">
              <p className="font-brand text-lg font-semibold text-[#3E131D]">
                No matching bills found
              </p>
              <p className="mt-1 text-xs text-[#756B69]">
                {bills.length === 0
                  ? 'Saved bills will appear here once you save or share a bill.'
                  : 'Try clearing the search query or switching to All Bills.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredBills.map((bill) => {
                const phoneDisplay = bill.customerPhone.trim()
                  ? validateWhatsAppPhone(bill.countryCode, bill.customerPhone).displayFormatted
                  : 'Walk-in';
                const statusColor =
                  bill.summary.paymentStatus === 'Paid'
                    ? 'border-emerald-200/80 bg-emerald-50/60 text-emerald-800'
                    : bill.summary.paymentStatus === 'Partially Paid'
                      ? 'border-amber-200/80 bg-amber-50/60 text-amber-800'
                      : 'border-[#E2D8CE] bg-[#F8F5F1] text-[#5C1827]';

                return (
                  <div
                    key={bill.id}
                    className="rounded-2xl border border-[#E7DFD7] bg-white p-3.5 shadow-2xs transition hover:border-[#D5C9BE] sm:p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#3E131D]">
                            {bill.invoiceNumber}
                          </span>
                          <span className="text-xs text-[#756B69]">
                            {formatDisplayDate(bill.invoiceDate)}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusColor}`}
                          >
                            {bill.summary.paymentStatus}
                          </span>
                        </div>

                        <p className="mt-1 truncate text-sm font-semibold text-[#242021]">
                          {bill.customerName.trim() || 'Walk-in Customer'}
                        </p>
                        <p className="text-xs text-[#756B69]">
                          {phoneDisplay} • {bill.summary.totalItems}{' '}
                          {bill.summary.totalItems === 1 ? 'item' : 'items'} •{' '}
                          {bill.paymentMethod}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-lg font-bold text-[#3E131D]">
                          {formatCurrencyFromPaise(
                            bill.summary.grandTotalPaise,
                            bill.shopSnapshot.currencySymbol || currencySymbol
                          )}
                        </p>
                        {bill.summary.balanceDuePaise > 0 && (
                          <p className="text-xs font-semibold text-[#5C1827]">
                            Due:{' '}
                            {formatCurrencyFromPaise(
                              bill.summary.balanceDuePaise,
                              bill.shopSnapshot.currencySymbol || currencySymbol
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#F3EEE8] pt-3">
                      <button
                        type="button"
                        onClick={() => onViewBill(bill)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-[#FAF8F6] px-3 text-xs font-semibold text-[#3E131D] transition hover:bg-white"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#756B69]" />
                        View Bill
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadBillPdf(bill)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-3 text-xs font-semibold text-[#544C4A] transition hover:bg-[#FAF8F6]"
                      >
                        <Download className="h-3.5 w-3.5 text-[#756B69]" />
                        Download PDF
                      </button>

                      <button
                        type="button"
                        onClick={() => onShareBillWhatsApp(bill)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#4E1522] px-3 text-xs font-semibold text-white transition hover:bg-[#3E131D]"
                      >
                        <Share2 className="h-3.5 w-3.5 text-[#DFC4AE]" />
                        Send on WhatsApp
                      </button>

                      <button
                        type="button"
                        onClick={() => onDuplicateBill(bill)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-3 text-xs font-semibold text-[#544C4A] transition hover:bg-[#FAF8F6]"
                      >
                        <CopyPlus className="h-3.5 w-3.5 text-[#9E8878]" />
                        Duplicate
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteBill(bill)}
                        className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200/80 bg-red-50/40 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
