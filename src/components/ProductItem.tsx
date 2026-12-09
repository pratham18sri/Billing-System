import React, { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_SIZE_OPTIONS,
  type ProductLineInput,
  type RecentProduct,
} from '../types/billing';
import { toPaise } from '../utils/calculations';
import { formatCurrencyFromPaise } from '../utils/formatters';

interface ProductItemProps {
  index: number;
  item: ProductLineInput;
  canRemove: boolean;
  recentProducts: RecentProduct[];
  currencySymbol: string;
  onUpdate: (id: string, patch: Partial<ProductLineInput>) => void;
  onRemove: (id: string) => void;
}

export const ProductItem: React.FC<ProductItemProps> = ({
  index,
  item,
  canRemove,
  recentProducts,
  currencySymbol,
  onUpdate,
  onRemove,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);

  const unitPricePaise = toPaise(item.unitPrice);
  const netPaise = Math.max(0, Math.floor(item.quantity || 0)) * unitPricePaise;

  const query = item.name.trim().toLowerCase();
  const matchingRecents = recentProducts
    .filter((p) => !query || p.name.toLowerCase().includes(query))
    .slice(0, 5);
  const matchingCategories = PRODUCT_CATEGORIES.filter(
    (cat) => !query || cat.toLowerCase().includes(query)
  ).slice(0, 6);

  return (
    <div className="animate-fade-slide rounded-2xl border border-[#E7DFD7] bg-[#FCFAF8] p-3.5 transition hover:border-[#D5C9BE] sm:p-4">
      {/* Top row: Item index + Line Total + Remove */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#756B69]">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#D8CEC4] bg-white text-[11px] font-semibold text-[#3E131D]">
            {index + 1}
          </span>
          Product
        </span>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-[#3E131D] sm:text-base">
            {formatCurrencyFromPaise(netPaise, currencySymbol)}
          </span>

          <button
            type="button"
            onClick={() => onRemove(item.id)}
            disabled={!canRemove}
            aria-label={`Remove product ${index + 1}`}
            title={canRemove ? 'Remove product' : 'At least one product row is required'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D8CE] bg-white text-[#756B69] transition hover:border-red-300 hover:bg-red-50/60 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Only 4 clean fields: Product Type, Size, Quantity, Cost */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        {/* Product Type / Name */}
        <div className="relative sm:col-span-5">
          <label
            htmlFor={`product-name-${item.id}`}
            className="mb-1 block text-xs font-medium text-[#544C4A]"
          >
            Product Type <span className="text-[#5C1827]">*</span>
          </label>
          <input
            id={`product-name-${item.id}`}
            type="text"
            value={item.name}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
            onChange={(e) => {
              onUpdate(item.id, { name: e.target.value });
              setShowSuggestions(true);
            }}
            placeholder="e.g. Western Top, Jeans..."
            className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] placeholder:text-[#A89E9B] focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
          />

          {showSuggestions && (matchingRecents.length > 0 || matchingCategories.length > 0) && (
            <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 max-h-56 overflow-y-auto rounded-xl border border-[#DDD4CC] bg-white p-1.5 shadow-md">
              {matchingRecents.length > 0 && (
                <div className="mb-1">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#9E8878]">
                    Recently Billed
                  </p>
                  {matchingRecents.map((recent) => (
                    <button
                      key={recent.name}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        onUpdate(item.id, {
                          name: recent.name,
                          sizePreset: recent.sizePreset,
                          customSize: recent.customSize,
                          unitPrice: recent.lastPrice,
                        });
                        setShowSuggestions(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-[#242021] transition hover:bg-[#F8F5F1]"
                    >
                      <span className="truncate font-medium">{recent.name}</span>
                      <span className="ml-2 shrink-0 font-semibold text-[#3E131D]">
                        {currencySymbol}
                        {recent.lastPrice.toLocaleString('en-IN')}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchingCategories.length > 0 && (
                <div>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#9A8F8C]">
                    Product Types
                  </p>
                  <div className="flex flex-wrap gap-1 px-1.5 pb-1">
                    {matchingCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onUpdate(item.id, { name: cat });
                          setShowSuggestions(false);
                        }}
                        className="rounded-lg border border-[#E2D8CE] bg-[#FAF8F6] px-2 py-1 text-xs font-medium text-[#3E131D] transition hover:border-[#C2B3A6] hover:bg-white"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Size */}
        <div className="sm:col-span-3">
          <label
            htmlFor={`product-size-${item.id}`}
            className="mb-1 block text-xs font-medium text-[#544C4A]"
          >
            Size
          </label>
          <div className="flex gap-1.5">
            <select
              id={`product-size-${item.id}`}
              value={item.sizePreset}
              onChange={(e) =>
                onUpdate(item.id, {
                  sizePreset: e.target.value as ProductLineInput['sizePreset'],
                })
              }
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white px-2.5 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            >
              {PRODUCT_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            {item.sizePreset === 'Custom' && (
              <input
                type="text"
                aria-label="Custom size"
                value={item.customSize}
                onChange={(e) => onUpdate(item.id, { customSize: e.target.value })}
                placeholder="28"
                className="h-11 w-16 shrink-0 rounded-xl border border-[#DDD4CC] bg-white px-2 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
              />
            )}
          </div>
        </div>

        {/* Quantity */}
        <div className="sm:col-span-2">
          <label
            htmlFor={`product-qty-${item.id}`}
            className="mb-1 block text-xs font-medium text-[#544C4A]"
          >
            Quantity
          </label>
          <div className="flex h-11 items-center rounded-xl border border-[#DDD4CC] bg-white p-1">
            <button
              type="button"
              onClick={() =>
                onUpdate(item.id, { quantity: Math.max(1, (item.quantity || 1) - 1) })
              }
              aria-label="Decrease quantity"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#544C4A] transition hover:bg-[#F8F5F1] active:scale-95"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              id={`product-qty-${item.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={item.quantity === 0 ? '' : item.quantity}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  onUpdate(item.id, { quantity: 0 });
                  return;
                }
                const parsed = Math.max(0, Math.floor(Number(raw)));
                onUpdate(item.id, { quantity: Number.isFinite(parsed) ? parsed : 1 });
              }}
              onBlur={() => {
                if (!item.quantity || item.quantity < 1) {
                  onUpdate(item.id, { quantity: 1 });
                }
              }}
              className="h-full w-full min-w-[24px] bg-transparent text-center text-sm font-semibold text-[#242021] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onUpdate(item.id, { quantity: (item.quantity || 1) + 1 })}
              aria-label="Increase quantity"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#544C4A] transition hover:bg-[#F8F5F1] active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Cost */}
        <div className="sm:col-span-2">
          <label
            htmlFor={`product-price-${item.id}`}
            className="mb-1 block text-xs font-medium text-[#544C4A]"
          >
            Cost ({currencySymbol}) <span className="text-[#5C1827]">*</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#756B69]">
              {currencySymbol}
            </span>
            <input
              id={`product-price-${item.id}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={item.unitPrice === 0 ? '' : item.unitPrice}
              onChange={(e) => {
                const val = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value));
                onUpdate(item.id, { unitPrice: Number.isFinite(val) ? val : 0 });
              }}
              placeholder="799"
              className="h-11 w-full rounded-xl border border-[#DDD4CC] bg-white pl-6 pr-2.5 text-sm font-semibold text-[#242021] placeholder:font-normal placeholder:text-[#A89E9B] focus:border-[#8C5B66] focus:outline-none focus:ring-2 focus:ring-[#8C5B66]/12"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
