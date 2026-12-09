import React from 'react';
import { Calendar, FileText, Phone, User, AlertCircle, CheckCircle2 } from 'lucide-react';
import { COUNTRY_CODES, validateWhatsAppPhone } from '../utils/phone';

interface CustomerDetailsProps {
  customerName: string;
  countryCode: string;
  customerPhone: string;
  invoiceDate: string;
  customerNotes: string;
  onChange: (fields: {
    customerName?: string;
    countryCode?: string;
    customerPhone?: string;
    invoiceDate?: string;
    customerNotes?: string;
  }) => void;
}

export const CustomerDetails: React.FC<CustomerDetailsProps> = ({
  customerName,
  countryCode,
  customerPhone,
  invoiceDate,
  customerNotes,
  onChange,
}) => {
  const phoneValidation = validateWhatsAppPhone(countryCode, customerPhone);
  const isKnownPreset = COUNTRY_CODES.some((c) => c.code === countryCode);

  return (
    <section
      aria-labelledby="customer-details-heading"
      className="rounded-2xl border border-[#E7DFD7] bg-white p-4 shadow-[0_1px_8px_rgba(36,32,33,0.03)] sm:p-5"
    >
      <div className="mb-4 border-b border-[#F3EEE8] pb-3">
        <h2
          id="customer-details-heading"
          className="font-brand text-xl font-semibold tracking-tight text-[#3E131D] sm:text-2xl"
        >
          Customer Details
        </h2>
        <p className="text-xs text-[#756B69]">
          Leave name &amp; phone blank for a quick walk-in bill. Bill numbers auto-increment from 1.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {/* Customer Name */}
        <div>
          <label
            htmlFor="customer-name"
            className="mb-1.5 block text-xs font-medium text-[#544C4A]"
          >
            Customer Name <span className="text-[#9A8F8C]">(Optional)</span>
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7988D]" />
            <input
              id="customer-name"
              type="text"
              value={customerName}
              onChange={(e) => onChange({ customerName: e.target.value })}
              placeholder="e.g. Riya Patel or Walk-in"
              autoComplete="name"
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white pl-9 pr-3 text-sm text-[#242021] placeholder:text-[#A89E9B] transition focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            />
          </div>
        </div>

        {/* Invoice Date */}
        <div>
          <label
            htmlFor="invoice-date"
            className="mb-1.5 block text-xs font-medium text-[#544C4A]"
          >
            Bill Date
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7988D]" />
            <input
              id="invoice-date"
              type="date"
              value={invoiceDate}
              onChange={(e) => onChange({ invoiceDate: e.target.value })}
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white pl-9 pr-3 text-sm text-[#242021] transition focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            />
          </div>
        </div>

        {/* Customer WhatsApp Number */}
        <div>
          <label
            htmlFor="customer-phone"
            className="mb-1.5 block text-xs font-medium text-[#544C4A]"
          >
            Customer WhatsApp Number{' '}
            <span className="text-[#9A8F8C]">(Optional for walk-in)</span>
          </label>
          <div className="flex gap-2">
            <div className="w-[96px] shrink-0">
              {isKnownPreset ? (
                <select
                  aria-label="Country Code"
                  value={countryCode}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      onChange({ countryCode: '+' });
                    } else {
                      onChange({ countryCode: e.target.value });
                    }
                  }}
                  className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-[#FAF8F6] px-2 text-xs font-medium text-[#242021] transition focus:border-[#8C5B66] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
                >
                  {COUNTRY_CODES.map((cc) => (
                    <option key={cc.code} value={cc.code}>
                      {cc.code}
                    </option>
                  ))}
                  <option value="__custom__">Other...</option>
                </select>
              ) : (
                <input
                  aria-label="Custom Country Code"
                  type="text"
                  value={countryCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^+\d]/g, '');
                    onChange({ countryCode: val.startsWith('+') ? val : `+${val}` });
                  }}
                  placeholder="+91"
                  maxLength={5}
                  className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-[#FAF8F6] px-2.5 text-center text-sm font-medium text-[#242021] focus:border-[#8C5B66] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
                />
              )}
            </div>

            <div className="relative min-w-0 flex-1">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7988D]" />
              <input
                id="customer-phone"
                type="tel"
                inputMode="tel"
                value={customerPhone}
                onChange={(e) => onChange({ customerPhone: e.target.value })}
                placeholder={countryCode === '+91' ? '98765 43210' : 'Phone number'}
                autoComplete="tel-national"
                aria-invalid={!phoneValidation.isValid}
                className={`h-11 w-full rounded-xl border bg-white pl-9 pr-8 text-sm text-[#242021] placeholder:text-[#A89E9B] transition focus:outline-none focus:ring-2 ${
                  !phoneValidation.isEmpty && !phoneValidation.isValid
                    ? 'border-red-300 bg-red-50/30 focus:border-red-400 focus:ring-red-100'
                    : 'border-[#DDD4CC] focus:border-[#8C5B66] focus:ring-[#8C5B66]/12'
                }`}
              />
              {!phoneValidation.isEmpty && (
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                  {phoneValidation.isValid ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600/80" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-500/80" />
                  )}
                </span>
              )}
            </div>
          </div>
          {!phoneValidation.isEmpty && !phoneValidation.isValid && (
            <p className="mt-1 text-xs font-medium text-red-600" role="alert">
              {phoneValidation.error}
            </p>
          )}
        </div>

        {/* Optional Notes */}
        <div>
          <label
            htmlFor="customer-notes"
            className="mb-1.5 block text-xs font-medium text-[#544C4A]"
          >
            Notes <span className="text-[#9A8F8C]">(Optional)</span>
          </label>
          <div className="relative">
            <FileText className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#A7988D]" />
            <input
              id="customer-notes"
              type="text"
              value={customerNotes}
              onChange={(e) => onChange({ customerNotes: e.target.value })}
              placeholder="e.g. Alteration, gift packing..."
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white pl-9 pr-3 text-sm text-[#242021] placeholder:text-[#A89E9B] transition focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
