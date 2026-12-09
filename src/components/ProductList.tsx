import React from 'react';
import { Plus, Sparkles } from 'lucide-react';
import type { ProductLineInput, RecentProduct } from '../types/billing';
import { ProductItem } from './ProductItem';

interface ProductListProps {
  items: ProductLineInput[];
  recentProducts: RecentProduct[];
  currencySymbol: string;
  onAddProduct: () => void;
  onAddRecentProduct: (recent: RecentProduct) => void;
  onUpdateProduct: (id: string, patch: Partial<ProductLineInput>) => void;
  onRemoveProduct: (id: string) => void;
}

export const ProductList: React.FC<ProductListProps> = ({
  items,
  recentProducts,
  currencySymbol,
  onAddProduct,
  onAddRecentProduct,
  onUpdateProduct,
  onRemoveProduct,
}) => {
  return (
    <section
      aria-labelledby="product-billing-heading"
      className="rounded-2xl border border-[#E7DFD7] bg-white p-4 shadow-[0_1px_8px_rgba(36,32,33,0.03)] sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EEE8] pb-3">
        <div>
          <h2
            id="product-billing-heading"
            className="font-brand text-xl font-semibold tracking-tight text-[#3E131D] sm:text-2xl"
          >
            Products
          </h2>
          <p className="text-xs text-[#756B69]">
            Add product type, size, quantity, and cost.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-[#FAF8F6] px-3.5 text-xs font-semibold text-[#3E131D] transition hover:border-[#B8A99D] hover:bg-white active:scale-[0.98] sm:text-sm"
        >
          <Plus className="h-4 w-4 text-[#5C1827]" />
          Add Product
        </button>
      </div>

      {/* Quick Recent Products Pill Bar */}
      {recentProducts.length > 0 && (
        <div className="mb-4 rounded-xl border border-[#EDE6DF] bg-[#FAF8F6] p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9E8878]">
            <Sparkles className="h-3.5 w-3.5" />
            Quick-Add Recent Items
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentProducts.slice(0, 6).map((recent) => (
              <button
                key={recent.name}
                type="button"
                onClick={() => onAddRecentProduct(recent)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D8CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3E131D] transition hover:border-[#B8A99D] hover:bg-[#F5F0EB] active:scale-[0.98]"
              >
                <span className="max-w-[150px] truncate">{recent.name}</span>
                <span className="text-[11px] text-[#756B69]">
                  {currencySymbol}
                  {recent.lastPrice.toLocaleString('en-IN')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.map((item, idx) => (
          <ProductItem
            key={item.id}
            index={idx}
            item={item}
            canRemove={items.length > 1}
            recentProducts={recentProducts}
            currencySymbol={currencySymbol}
            onUpdate={onUpdateProduct}
            onRemove={onRemoveProduct}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onAddProduct}
        className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D5C9BE] bg-[#FAF8F6] text-sm font-medium text-[#544C4A] transition hover:border-[#8C5B66] hover:bg-white hover:text-[#3E131D] active:scale-[0.99]"
      >
        <Plus className="h-4 w-4" />
        Add Another Product
      </button>
    </section>
  );
};
