import React, { useRef, useState } from 'react';
import { RotateCcw, Save, Upload, X } from 'lucide-react';
import type { PdfSize, ShopSettings } from '../types/billing';
import { DEFAULT_SHOP_SETTINGS } from '../services/storage';

interface SettingsModalProps {
  settings: ShopSettings;
  onSave: (updated: ShopSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [form, setForm] = useState<ShopSettings>(() => ({
    ...settings,
    tax: { ...settings.tax },
  }));
  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, customLogoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      brandName: form.brandName.trim() || DEFAULT_SHOP_SETTINGS.brandName,
      storeAddress: form.storeAddress.trim() || DEFAULT_SHOP_SETTINGS.storeAddress,
      businessWhatsApp:
        form.businessWhatsApp.trim() || DEFAULT_SHOP_SETTINGS.businessWhatsApp,
      invoicePrefix: form.invoicePrefix.trim().toUpperCase().replace(/[^A-Z0-9-]/g, ''),
      footerLine1: form.footerLine1.trim() || DEFAULT_SHOP_SETTINGS.footerLine1,
      footerLine2: form.footerLine2.trim() || DEFAULT_SHOP_SETTINGS.footerLine2,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#242021]/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#E7DFD7] bg-[#F8F5F1] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E7DFD7] bg-white px-4 py-3.5 sm:px-6">
          <div>
            <h2
              id="settings-modal-title"
              className="font-brand text-2xl font-semibold text-[#3E131D]"
            >
              Shop Settings
            </h2>
            <p className="text-xs text-[#756B69]">
              Saved locally on this device for receipts &amp; PDFs.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D8CE] bg-white text-[#544C4A] transition hover:bg-[#FAF8F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
          {/* Brand & Logo */}
          <div className="rounded-2xl border border-[#E7DFD7] bg-white p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#9E8878]">
              Brand &amp; Store Identity
            </h3>

            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#ECE4DC] bg-[#FAF8F6] p-3">
              <img
                src={form.customLogoDataUrl || '/logo.jpg'}
                alt="Current Brand Logo"
                className="h-14 w-14 rounded-xl border border-[#E7DFD7] bg-white object-contain"
              />
              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DDD4CC] bg-white px-3 text-xs font-semibold text-[#3E131D] transition hover:bg-[#FAF8F6]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#756B69]" />
                  Change Logo
                </button>
                {form.customLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, customLogoDataUrl: '' }))}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E2D8CE] bg-white px-2.5 text-xs font-medium text-[#5C1827]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Default
                  </button>
                )}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoUpload(file);
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={form.brandName}
                  onChange={(e) => setForm((p) => ({ ...p, brandName: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Business WhatsApp Number
                </label>
                <input
                  type="text"
                  value={form.businessWhatsApp}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, businessWhatsApp: e.target.value }))
                  }
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Store Address
                </label>
                <textarea
                  rows={2}
                  value={form.storeAddress}
                  onChange={(e) => setForm((p) => ({ ...p, storeAddress: e.target.value }))}
                  className="w-full rounded-xl border border-[#DDD4CC] bg-white px-3 py-2 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Invoice & PDF Defaults */}
          <div className="rounded-2xl border border-[#E7DFD7] bg-white p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#9E8878]">
              Bill &amp; Receipt Preferences
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Bill Prefix <span className="text-[#9A8F8C]">(Opt.)</span>
                </label>
                <input
                  type="text"
                  value={form.invoicePrefix}
                  onChange={(e) => setForm((p) => ({ ...p, invoicePrefix: e.target.value }))}
                  placeholder="VV"
                  maxLength={8}
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm font-semibold uppercase text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Default Currency
                </label>
                <input
                  type="text"
                  readOnly
                  value="INR (₹)"
                  className="h-10 w-full cursor-default rounded-xl border border-[#ECE4DC] bg-[#FAF8F6] px-3 text-sm font-semibold text-[#3E131D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Default PDF Size
                </label>
                <select
                  value={form.defaultPdfSize}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, defaultPdfSize: e.target.value as PdfSize }))
                  }
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                >
                  <option value="A5">A5 Portrait (Default)</option>
                  <option value="A4">A4 Portrait</option>
                  <option value="80mm">80mm Thermal POS</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Receipt Footer Line 1
                </label>
                <input
                  type="text"
                  value={form.footerLine1}
                  onChange={(e) => setForm((p) => ({ ...p, footerLine1: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                  Receipt Footer Line 2
                </label>
                <input
                  type="text"
                  value={form.footerLine2}
                  onChange={(e) => setForm((p) => ({ ...p, footerLine2: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Optional GST / Tax Settings */}
          <div className="rounded-2xl border border-[#E7DFD7] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#9E8878]">
                  Optional Tax / GST Settings
                </h3>
                <p className="text-xs text-[#756B69]">
                  Disabled by default. Enable only if issuing GST tax invoices with your GSTIN.
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.tax.enabled}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      tax: { ...p.tax, enabled: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[#4E1522]"
                />
                <span className="text-xs font-semibold text-[#3E131D]">Enable GST</span>
              </label>
            </div>

            {form.tax.enabled && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#F3EEE8] pt-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={form.tax.gstin}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        tax: { ...p.tax, gstin: e.target.value.toUpperCase() },
                      }))
                    }
                    placeholder="24XXXXXXXXXX1Z5"
                    className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm uppercase text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                    Default HSN Code (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.tax.hsnCode}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        tax: { ...p.tax, hsnCode: e.target.value },
                      }))
                    }
                    placeholder="e.g. 6206"
                    className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                    GST Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    step="0.5"
                    value={form.tax.ratePercent}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        tax: {
                          ...p.tax,
                          ratePercent: Math.min(28, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#544C4A]">
                    Tax Mode
                  </label>
                  <select
                    value={form.tax.taxMode}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        tax: {
                          ...p.tax,
                          taxMode: e.target.value as ShopSettings['tax']['taxMode'],
                        },
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DDD4CC] bg-white px-3 text-sm text-[#242021] focus:border-[#8C5B66] focus:outline-none"
                  >
                    <option value="CGST_SGST">CGST + SGST (Intra-state)</option>
                    <option value="IGST">IGST (Inter-state)</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E7DFD7] bg-white px-4 py-3 safe-bottom sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#DDD4CC] bg-white px-4 text-sm font-medium text-[#544C4A] hover:bg-[#FAF8F6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4E1522] px-5 text-sm font-semibold text-white hover:bg-[#3E131D]"
          >
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
};
