import React from 'react';
import { History, Plus, Settings, WifiOff } from 'lucide-react';
import { formatDisplayDate, getTodayIstDateString } from '../utils/formatters';

interface HeaderProps {
  brandName: string;
  logoSrc: string;
  savedBillsCount: number;
  isOffline: boolean;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onNewBill: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  brandName,
  logoSrc,
  savedBillsCount,
  isOffline,
  onOpenHistory,
  onOpenSettings,
  onNewBill,
}) => {
  const todayLabel = formatDisplayDate(getTodayIstDateString());

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7DFD7] bg-white/95 backdrop-blur-md safe-top">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        {/* Brand Logo + Studio Title */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <img
            src={logoSrc || '/logo.jpg'}
            alt={brandName}
            className="h-11 w-11 shrink-0 rounded-xl border border-[#E7DFD7] bg-[#F8F5F1] object-contain sm:h-12 sm:w-12"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-brand truncate text-base font-semibold tracking-wide text-[#3E131D] sm:text-xl">
                VAIN &amp; VAGUE
              </p>
              <span className="hidden text-xs text-[#C7B9AE] sm:inline">•</span>
              <span className="hidden text-xs font-medium text-[#756B69] sm:inline">
                Billing Studio
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#756B69] sm:text-xs">
              <span>{todayLabel}</span>
              {isOffline && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E2D8CE] bg-[#F8F5F1] px-2 py-0.5 text-[10px] font-medium text-[#5C1827]">
                  <WifiOff className="h-3 w-3" />
                  Offline
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Compact Header Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="Open Bill History"
            title="Bill History"
            className="relative inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2D8CE] bg-white px-2.5 text-xs font-medium text-[#3E131D] transition hover:border-[#C7B5A6] hover:bg-[#F8F5F1] active:scale-[0.98] sm:px-3.5 sm:text-sm"
          >
            <History className="h-4 w-4 text-[#756B69]" />
            <span className="hidden md:inline">History</span>
            {savedBillsCount > 0 && (
              <span className="inline-flex min-w-[18px] items-center justify-center rounded-full border border-[#E2D8CE] bg-[#F4EEE9] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#3E131D]">
                {savedBillsCount > 99 ? '99+' : savedBillsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Shop Settings"
            title="Shop Settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2D8CE] bg-white text-[#756B69] transition hover:border-[#C7B5A6] hover:bg-[#F8F5F1] hover:text-[#3E131D] active:scale-[0.98]"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onNewBill}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4E1522] px-3 text-xs font-semibold text-white transition hover:bg-[#3E131D] active:scale-[0.98] sm:px-4 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>New Bill</span>
          </button>
        </div>
      </div>
    </header>
  );
};
