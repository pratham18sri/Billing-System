import React from 'react';
import { Banknote, CreditCard, Landmark, Smartphone, Split } from 'lucide-react';
import {
  PAYMENT_METHODS,
  type BillingSummaryResult,
  type PaymentMethod,
} from '../types/billing';
import { fromPaise } from '../utils/calculations';
import { formatCurrencyFromPaise } from '../utils/formatters';

interface PaymentDetailsProps {
  paymentMethod: PaymentMethod;
  amountReceived: number;
  autoSyncFullPayment: boolean;
  summary: BillingSummaryResult;
  currencySymbol: string;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  onChangeAmountReceived: (amount: number, autoSyncFullPayment: boolean) => void;
}

const METHOD_ICONS: Record<PaymentMethod, React.ReactNode> = {
  Cash: <Banknote className="h-4 w-4" />,
  UPI: <Smartphone className="h-4 w-4" />,
  'Debit/Credit Card': <CreditCard className="h-4 w-4" />,
  'Online Transfer': <Landmark className="h-4 w-4" />,
  'Split Payment': <Split className="h-4 w-4" />,
};

export const PaymentDetails: React.FC<PaymentDetailsProps> = ({
  paymentMethod,
  amountReceived,
  autoSyncFullPayment,
  summary,
  currencySymbol,
  onChangePaymentMethod,
  onChangeAmountReceived,
}) => {
  const grandTotalRupees = fromPaise(summary.grandTotalPaise);

  return (
    <section
      aria-labelledby="payment-details-heading"
      className="rounded-2xl border border-[#E7DFD7] bg-white p-4 shadow-[0_1px_8px_rgba(36,32,33,0.03)] sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EEE8] pb-3">
        <div>
          <h2
            id="payment-details-heading"
            className="font-brand text-xl font-semibold tracking-tight text-[#3E131D] sm:text-2xl"
          >
            Payment Details
          </h2>
          <p className="text-xs text-[#756B69]">
            Select payment mode and optional cash tendered for change calculation.
          </p>
        </div>

        <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50/60 px-3 py-1 text-xs font-semibold text-emerald-800">
          Paid
        </span>
      </div>

      {/* Calm Payment Method Selection */}
      <div className="mb-4">
        <span className="mb-2 block text-xs font-medium text-[#544C4A]">
          Payment Method
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PAYMENT_METHODS.map((method) => {
            const active = paymentMethod === method;
            return (
              <button
                key={method}
                type="button"
                onClick={() => onChangePaymentMethod(method)}
                className={`flex h-11 items-center gap-2 rounded-xl border px-3 text-left text-xs font-medium transition active:scale-[0.98] sm:text-sm ${
                  active
                    ? 'border-[#3E131D] bg-[#F6F1EC] font-semibold text-[#3E131D] ring-1 ring-[#3E131D]/15'
                    : 'border-[#E2D8CE] bg-white text-[#544C4A] hover:border-[#C7B5A6] hover:bg-[#FAF8F6]'
                }`}
              >
                <span className={active ? 'text-[#5C1827]' : 'text-[#9E8878]'}>
                  {METHOD_ICONS[method]}
                </span>
                <span className="truncate">{method}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount Received + Quick Cash Presets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="amount-received"
            className="mb-1.5 block text-xs font-medium text-[#544C4A]"
          >
            Amount Received ({currencySymbol})
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#756B69]">
              {currencySymbol}
            </span>
            <input
              id="amount-received"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={
                autoSyncFullPayment
                  ? grandTotalRupees === 0
                    ? ''
                    : grandTotalRupees
                  : amountReceived === 0
                    ? ''
                    : amountReceived
              }
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  onChangeAmountReceived(0, false);
                  return;
                }
                const val = Math.max(0, Number(raw));
                onChangeAmountReceived(Number.isFinite(val) ? val : grandTotalRupees, false);
              }}
              onBlur={() => {
                if (amountReceived <= grandTotalRupees) {
                  onChangeAmountReceived(grandTotalRupees, true);
                }
              }}
              placeholder={String(grandTotalRupees || 0)}
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white pl-7 pr-3 text-sm font-semibold text-[#242021] placeholder:text-[#A89E9B] focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChangeAmountReceived(grandTotalRupees, true)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                autoSyncFullPayment
                  ? 'border-[#3E131D] bg-[#F4EEE9] text-[#3E131D]'
                  : 'border-[#E2D8CE] bg-white text-[#544C4A] hover:bg-[#FAF8F6]'
              }`}
            >
              Exact ({formatCurrencyFromPaise(summary.grandTotalPaise, currencySymbol)})
            </button>
            {paymentMethod === 'Cash' && (
              <>
                {[500, 1000, 2000].map((note) => (
                  <button
                    key={note}
                    type="button"
                    onClick={() => {
                      const current = autoSyncFullPayment ? 0 : amountReceived;
                      onChangeAmountReceived(current + note, false);
                    }}
                    className="rounded-lg border border-[#E2D8CE] bg-white px-2 py-1 text-xs font-medium text-[#544C4A] transition hover:bg-[#FAF8F6]"
                  >
                    +{currencySymbol}
                    {note}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        {/* Paid Status / Change to Return */}
        <div className="flex flex-col justify-center rounded-xl border border-[#E7DFD7] bg-[#FAF8F6] p-3.5">
          {summary.changeToReturnPaise > 0 ? (
            <>
              <span className="text-xs font-medium text-emerald-800">
                Change to Return
              </span>
              <span className="mt-0.5 text-xl font-bold text-emerald-700">
                {formatCurrencyFromPaise(summary.changeToReturnPaise, currencySymbol)}
              </span>
              <span className="mt-0.5 text-[11px] text-[#756B69]">
                Cash received exceeds bill total.
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-medium text-[#756B69]">Payment Status</span>
              <span className="mt-0.5 text-xl font-bold text-[#3E131D]">
                Paid in Full
              </span>
              <span className="mt-0.5 text-[11px] text-[#756B69]">
                {formatCurrencyFromPaise(summary.grandTotalPaise, currencySymbol)} via{' '}
                {paymentMethod}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
