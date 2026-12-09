import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Info,
  Share2,
  X,
} from 'lucide-react';
import { BillHistory } from './components/BillHistory';
import { BillingSummary } from './components/BillingSummary';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CustomerDetails } from './components/CustomerDetails';
import { Header } from './components/Header';
import { InvoicePreview } from './components/InvoicePreview';
import { PaymentDetails } from './components/PaymentDetails';
import { ProductList } from './components/ProductList';
import { SettingsModal } from './components/SettingsModal';
import {
  generateInvoicePdf,
  preloadPdfAssets,
  triggerBlobDownload,
} from './services/pdfGenerator';
import {
  clearActiveDraft,
  createEmptyProductLine,
  createFreshDraft,
  deleteSavedBill,
  exportBackupJson,
  hasUnsavedDraftContent,
  importBackupJson,
  loadActiveDraft,
  loadBills,
  loadRecentProducts,
  loadSettings,
  persistSavedBill,
  saveActiveDraft,
  saveSettings,
} from './services/storage';
import {
  buildCustomerWhatsAppUrl,
  buildWhatsAppMessage,
  shareBillPdfOnWhatsApp,
} from './services/whatsappShare';
import type {
  DiscountType,
  InvoiceDraft,
  PdfSize,
  ProductLineInput,
  RecentProduct,
  SavedBill,
  ShopSettings,
} from './types/billing';
import { calculateBillingSummary, fromPaise } from './utils/calculations';
import { formatCurrencyFromPaise, getTodayIstDateString } from './utils/formatters';
import { validateWhatsAppPhone } from './utils/phone';

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function App() {
  const [settings, setSettings] = useState<ShopSettings>(() => loadSettings());
  const [bills, setBills] = useState<SavedBill[]>(() => loadBills());
  const [recentProducts, setRecentProducts] = useState<RecentProduct[]>(() =>
    loadRecentProducts()
  );

  const [initialRecovered] = useState<boolean>(() => Boolean(loadActiveDraft()));
  const [draft, setDraft] = useState<InvoiceDraft>(() => {
    const recovered = loadActiveDraft();
    return recovered ?? createFreshDraft(loadSettings());
  });
  const [showRecoveredBanner, setShowRecoveredBanner] = useState<boolean>(
    initialRecovered
  );

  const [pdfSize, setPdfSize] = useState<PdfSize>(() => loadSettings().defaultPdfSize);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [previewBill, setPreviewBill] = useState<SavedBill | null>(null);
  const [previewIsSaved, setPreviewIsSaved] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [shareNotice, setShareNotice] = useState<{
    message: string;
    whatsappUrl: string | null;
    mode: 'native-share' | 'cancelled' | 'fallback-downloaded';
  } | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (type: ToastState['type'], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    preloadPdfAssets(settings.customLogoDataUrl);
  }, [settings.customLogoDataUrl]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (hasUnsavedDraftContent(draft)) {
      saveActiveDraft(draft);
    } else {
      clearActiveDraft();
    }
  }, [draft]);

  const isSavedInvoice = useMemo(
    () => bills.some((b) => b.id === draft.id),
    [bills, draft.id]
  );

  const preliminarySummary = useMemo(
    () =>
      calculateBillingSummary({
        items: draft.items,
        billDiscountType: draft.billDiscountType,
        billDiscountValue: draft.billDiscountValue,
        amountReceived: draft.amountReceived,
        tax: settings.tax,
      }),
    [draft.items, draft.billDiscountType, draft.billDiscountValue, draft.amountReceived, settings.tax]
  );

  const effectiveAmountReceived = draft.autoSyncFullPayment
    ? fromPaise(preliminarySummary.grandTotalPaise)
    : draft.amountReceived;

  const summary = useMemo(() => {
    if (!draft.autoSyncFullPayment) return preliminarySummary;
    return calculateBillingSummary({
      items: draft.items,
      billDiscountType: draft.billDiscountType,
      billDiscountValue: draft.billDiscountValue,
      amountReceived: effectiveAmountReceived,
      tax: settings.tax,
    });
  }, [
    draft.autoSyncFullPayment,
    draft.items,
    draft.billDiscountType,
    draft.billDiscountValue,
    effectiveAmountReceived,
    preliminarySummary,
    settings.tax,
  ]);

  const logoSrc = settings.customLogoDataUrl || '/logo.jpg';

  const validateDraft = (): string | null => {
    const phoneCheck = validateWhatsAppPhone(draft.countryCode, draft.customerPhone);
    if (!phoneCheck.isEmpty && !phoneCheck.isValid) {
      return phoneCheck.error || 'Please enter a valid customer WhatsApp number.';
    }

    const nonEmptyItems = draft.items.filter(
      (item) => item.name.trim() !== '' || item.unitPrice > 0
    );
    if (nonEmptyItems.length === 0) {
      return 'Add at least one product with a product type and cost.';
    }

    for (let i = 0; i < draft.items.length; i += 1) {
      const item = draft.items[i];
      const isRowTouched =
        draft.items.length === 1 || item.name.trim() !== '' || item.unitPrice > 0;
      if (!isRowTouched) continue;

      if (!item.name.trim()) {
        return `Product #${i + 1} is missing a product type.`;
      }
      if (!item.quantity || item.quantity < 1) {
        return `Product #${i + 1} must have a quantity of at least 1.`;
      }
      if (!Number.isFinite(item.unitPrice) || item.unitPrice <= 0) {
        return `Product #${i + 1} (${item.name.trim()}) must have a cost greater than 0.`;
      }
    }

    return null;
  };

  const buildSavedBillFromDraft = (): SavedBill => {
    const cleanItems = draft.items.filter(
      (item) => item.name.trim() !== '' && item.unitPrice > 0 && item.quantity >= 1
    );
    const cleanSummary = calculateBillingSummary({
      items: cleanItems,
      billDiscountType: draft.billDiscountType,
      billDiscountValue: draft.billDiscountValue,
      amountReceived: effectiveAmountReceived,
      tax: settings.tax,
    });
    const nowIso = new Date().toISOString();

    return {
      id: draft.id,
      invoiceNumber: draft.invoiceNumber,
      invoiceDate: draft.invoiceDate || getTodayIstDateString(),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      customerName: draft.customerName.trim(),
      countryCode: draft.countryCode,
      customerPhone: draft.customerPhone.trim(),
      customerNotes: draft.customerNotes.trim(),
      items: cleanItems,
      billDiscountType: draft.billDiscountType,
      billDiscountValue: draft.billDiscountValue,
      paymentMethod: draft.paymentMethod,
      amountReceived: effectiveAmountReceived,
      summary: cleanSummary,
      taxSnapshot: { ...settings.tax },
      shopSnapshot: {
        brandName: settings.brandName,
        categoryLabel: settings.categoryLabel,
        storeAddress: settings.storeAddress,
        businessWhatsApp: settings.businessWhatsApp,
        currencySymbol: settings.currencySymbol,
        footerLine1: settings.footerLine1,
        footerLine2: settings.footerLine2,
      },
    };
  };

  const handleSaveBill = (): SavedBill | null => {
    const validationError = validateDraft();
    if (validationError) {
      showToast('error', validationError);
      return null;
    }

    const candidate = buildSavedBillFromDraft();
    const result = persistSavedBill(candidate, settings.invoicePrefix);
    setBills(result.bills);
    setRecentProducts(loadRecentProducts());
    setDraft((prev) => ({
      ...prev,
      id: result.bill.id,
      invoiceNumber: result.bill.invoiceNumber,
    }));
    clearActiveDraft();

    showToast(
      'success',
      result.isNew
        ? `Bill ${result.bill.invoiceNumber} saved to Bill History.`
        : `Bill ${result.bill.invoiceNumber} updated.`
    );
    return result.bill;
  };

  const handlePreviewBill = () => {
    const validationError = validateDraft();
    if (validationError) {
      showToast('error', validationError);
      return;
    }
    const candidate = buildSavedBillFromDraft();
    setShareNotice(null);
    setPreviewIsSaved(isSavedInvoice);
    setPreviewBill(candidate);
  };

  const handleDownloadBillPdf = async (targetBill?: SavedBill) => {
    let billToDownload = targetBill;
    if (!billToDownload) {
      const saved = handleSaveBill();
      if (!saved) return;
      billToDownload = saved;
      setPreviewBill((prev) => (prev ? saved : prev));
      setPreviewIsSaved(true);
    }

    try {
      setIsGeneratingPdf(true);
      const { blob, filename } = await generateInvoicePdf(
        billToDownload,
        pdfSize,
        settings.customLogoDataUrl
      );
      triggerBlobDownload(blob, filename);
      showToast('success', `PDF downloaded: ${filename}`);
    } catch {
      showToast('error', 'Failed to generate PDF receipt. Please try again.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleShareBillWhatsApp = async (targetBill?: SavedBill) => {
    let billToShare = targetBill;
    if (!billToShare) {
      const saved = handleSaveBill();
      if (!saved) return;
      billToShare = saved;
      setPreviewBill(saved);
      setPreviewIsSaved(true);
    }

    try {
      setIsGeneratingPdf(true);
      const outcome = await shareBillPdfOnWhatsApp({
        bill: billToShare,
        pdfSize,
        customLogoDataUrl: settings.customLogoDataUrl,
      });

      setShareNotice({
        mode: outcome.mode,
        message: outcome.message,
        whatsappUrl: outcome.whatsappUrl,
      });

      showToast('info', outcome.message);
    } catch {
      showToast('error', 'Could not prepare PDF for WhatsApp sharing.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleOpenCustomerChat = (targetBill?: SavedBill) => {
    const billObj =
      targetBill ?? (validateDraft() === null ? buildSavedBillFromDraft() : null);
    if (!billObj) {
      const err = validateDraft();
      if (err) showToast('error', err);
      return;
    }

    const msg = buildWhatsAppMessage(billObj);
    const chat = buildCustomerWhatsAppUrl(
      billObj.countryCode,
      billObj.customerPhone,
      msg
    );
    if (!chat.url) {
      showToast('error', chat.error || 'Enter a valid customer WhatsApp number first.');
      return;
    }
    const win = window.open(chat.url, '_blank', 'noopener,noreferrer');
    if (!win) {
      setPreviewBill(billObj);
      setPreviewIsSaved(bills.some((b) => b.id === billObj.id));
      setShareNotice({
        mode: 'fallback-downloaded',
        message:
          'Pop-up blocked by browser. Click "Open Customer Chat in WhatsApp" below.',
        whatsappUrl: chat.url,
      });
    }
  };

  const handleCopyBillMessage = async (targetBill?: SavedBill) => {
    const billObj =
      targetBill ?? (validateDraft() === null ? buildSavedBillFromDraft() : null);
    if (!billObj) {
      const err = validateDraft();
      if (err) showToast('error', err);
      return;
    }
    const text = buildWhatsAppMessage(billObj);
    try {
      await navigator.clipboard.writeText(text);
      showToast('success', 'Bill message copied to clipboard.');
    } catch {
      showToast('error', 'Clipboard access unavailable in this browser.');
    }
  };

  const resetToNewBill = () => {
    clearActiveDraft();
    setDraft(createFreshDraft(settings));
    setShowRecoveredBanner(false);
    setPreviewBill(null);
    setShareNotice(null);
  };

  const handleNewBillRequest = () => {
    if (!isSavedInvoice && hasUnsavedDraftContent(draft)) {
      setConfirmState({
        title: 'Start a New Bill?',
        message:
          'You have unsaved items or customer details in the current bill. Resetting will clear this draft.',
        confirmLabel: 'Discard & New Bill',
        destructive: true,
        onConfirm: () => {
          setConfirmState(null);
          resetToNewBill();
          showToast('info', 'Started a fresh bill.');
        },
      });
      return;
    }
    resetToNewBill();
    showToast('info', 'Ready for a new bill.');
  };

  const handleAddProduct = () => {
    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyProductLine()],
    }));
  };

  const handleAddRecentProduct = (recent: RecentProduct) => {
    setDraft((prev) => {
      const firstEmptyIdx = prev.items.findIndex(
        (item) => item.name.trim() === '' && item.unitPrice === 0
      );
      if (firstEmptyIdx >= 0) {
        const nextItems = [...prev.items];
        nextItems[firstEmptyIdx] = {
          ...nextItems[firstEmptyIdx],
          name: recent.name,
          sizePreset: recent.sizePreset,
          customSize: recent.customSize,
          unitPrice: recent.lastPrice,
        };
        return { ...prev, items: nextItems };
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            ...createEmptyProductLine(),
            name: recent.name,
            sizePreset: recent.sizePreset,
            customSize: recent.customSize,
            unitPrice: recent.lastPrice,
          },
        ],
      };
    });
  };

  const handleUpdateProduct = (id: string, patch: Partial<ProductLineInput>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleRemoveProduct = (id: string) => {
    setDraft((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((item) => item.id !== id),
      };
    });
  };

  const handleDuplicateBill = (bill: SavedBill) => {
    const fresh = createFreshDraft(settings);
    setDraft({
      ...fresh,
      customerName: bill.customerName,
      countryCode: bill.countryCode,
      customerPhone: bill.customerPhone,
      customerNotes: bill.customerNotes,
      items: bill.items.map((it) => ({
        ...it,
        id: createEmptyProductLine().id,
      })),
      billDiscountType: bill.billDiscountType,
      billDiscountValue: bill.billDiscountValue,
      paymentMethod: bill.paymentMethod,
      amountReceived: 0,
      autoSyncFullPayment: true,
    });
    setShowHistory(false);
    showToast('info', `Duplicated ${bill.invoiceNumber} into a new draft.`);
  };

  const handleDeleteBillRequest = (bill: SavedBill) => {
    setConfirmState({
      title: `Delete ${bill.invoiceNumber}?`,
      message: `This will permanently remove bill ${bill.invoiceNumber} from local Bill History on this device.`,
      confirmLabel: 'Delete Bill',
      destructive: true,
      onConfirm: () => {
        const nextBills = deleteSavedBill(bill.id);
        setBills(nextBills);
        setConfirmState(null);
        showToast('info', `Deleted bill ${bill.invoiceNumber}.`);
      },
    });
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const filename = `Vain_Vague_Billing_Backup_${getTodayIstDateString()}.json`;
    triggerBlobDownload(blob, filename);
    showToast('success', 'Backup JSON downloaded.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const result = importBackupJson(text);
      setSettings(result.settings);
      setBills(result.bills);
      setRecentProducts(result.recentProducts);
      setPdfSize(result.settings.defaultPdfSize);
      if (!hasUnsavedDraftContent(draft)) {
        setDraft(createFreshDraft(result.settings));
      }
      showToast('success', `Backup restored (${result.billsCount} total bills).`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to import backup JSON.'
      );
    }
  };

  const handleSaveSettings = (updated: ShopSettings) => {
    saveSettings(updated);
    setSettings(updated);
    setPdfSize(updated.defaultPdfSize);
    if (!isSavedInvoice && !hasUnsavedDraftContent(draft)) {
      setDraft(createFreshDraft(updated));
    }
    setShowSettings(false);
    showToast('success', 'Shop settings saved.');
  };

  return (
    <div className="min-h-screen bg-[#F8F5F1] text-[#242021]">
      <Header
        brandName={settings.brandName}
        logoSrc={logoSrc}
        savedBillsCount={bills.length}
        isOffline={isOffline}
        onOpenHistory={() => setShowHistory(true)}
        onOpenSettings={() => setShowSettings(true)}
        onNewBill={handleNewBillRequest}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-16 z-[70] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:top-20"
        >
          <div
            className={`animate-fade-slide flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg sm:text-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-white text-emerald-900'
                : toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-[#E2D8CE] bg-white text-[#3E131D]'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-[#9E8878]" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-60 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-3 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-10">
        {showRecoveredBanner && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-[#E7DFD7] bg-white px-4 py-2.5 text-xs text-[#544C4A] shadow-2xs">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-[#9E8878]" />
              <span>Unsaved bill draft restored from your previous session.</span>
            </div>
            <button
              type="button"
              onClick={() => setShowRecoveredBanner(false)}
              className="font-semibold text-[#3E131D] hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <CustomerDetails
              customerName={draft.customerName}
              countryCode={draft.countryCode}
              customerPhone={draft.customerPhone}
              invoiceDate={draft.invoiceDate}
              customerNotes={draft.customerNotes}
              onChange={(fields) => setDraft((prev) => ({ ...prev, ...fields }))}
            />

            <ProductList
              items={draft.items}
              recentProducts={recentProducts}
              currencySymbol={settings.currencySymbol}
              onAddProduct={handleAddProduct}
              onAddRecentProduct={handleAddRecentProduct}
              onUpdateProduct={handleUpdateProduct}
              onRemoveProduct={handleRemoveProduct}
            />

            <PaymentDetails
              paymentMethod={draft.paymentMethod}
              amountReceived={effectiveAmountReceived}
              autoSyncFullPayment={draft.autoSyncFullPayment}
              summary={summary}
              currencySymbol={settings.currencySymbol}
              onChangePaymentMethod={(paymentMethod) =>
                setDraft((prev) => ({ ...prev, paymentMethod }))
              }
              onChangeAmountReceived={(amountReceived, autoSyncFullPayment) =>
                setDraft((prev) => ({
                  ...prev,
                  amountReceived,
                  autoSyncFullPayment,
                }))
              }
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <BillingSummary
              summary={summary}
              billDiscountType={draft.billDiscountType}
              billDiscountValue={draft.billDiscountValue}
              tax={settings.tax}
              currencySymbol={settings.currencySymbol}
              pdfSize={pdfSize}
              isSavingOrGenerating={isGeneratingPdf}
              isSavedInvoice={isSavedInvoice}
              onChangeBillDiscount={(type: DiscountType, value: number) =>
                setDraft((prev) => ({
                  ...prev,
                  billDiscountType: type,
                  billDiscountValue: value,
                }))
              }
              onChangePdfSize={setPdfSize}
              onPreviewBill={handlePreviewBill}
              onSaveBill={() => {
                handleSaveBill();
              }}
              onDownloadPdf={() => {
                void handleDownloadBillPdf();
              }}
              onShareWhatsApp={() => {
                void handleShareBillWhatsApp();
              }}
              onOpenCustomerChat={() => handleOpenCustomerChat()}
              onCopyMessage={() => {
                void handleCopyBillMessage();
              }}
            />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7DFD7] bg-white/95 px-3 pt-2.5 backdrop-blur-md safe-bottom lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#756B69]">
              Grand Total ({summary.totalItems}{' '}
              {summary.totalItems === 1 ? 'item' : 'items'})
            </p>
            <p className="truncate text-lg font-bold text-[#3E131D]">
              {formatCurrencyFromPaise(summary.grandTotalPaise, settings.currencySymbol)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePreviewBill}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#D8CEC4] bg-white px-3.5 text-xs font-semibold text-[#3E131D] active:scale-[0.98]"
            >
              <Eye className="h-4 w-4 text-[#756B69]" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => {
                void handleShareBillWhatsApp();
              }}
              disabled={isGeneratingPdf}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#4E1522] px-4 text-xs font-semibold text-white active:scale-[0.98] disabled:opacity-60"
            >
              <Share2 className="h-4 w-4 text-[#DFC4AE]" />
              {isGeneratingPdf ? 'PDF...' : 'Send WhatsApp'}
            </button>
          </div>
        </div>
      </div>

      {/* Invoice Preview Modal */}
      {previewBill && (
        <InvoicePreview
          bill={previewBill}
          logoSrc={logoSrc}
          pdfSize={pdfSize}
          isGeneratingPdf={isGeneratingPdf}
          isSaved={previewIsSaved}
          shareNotice={shareNotice}
          onChangePdfSize={setPdfSize}
          onClose={() => setPreviewBill(null)}
          onSaveAndFinalize={() => {
            const saved = handleSaveBill();
            if (saved) {
              setPreviewBill(saved);
              setPreviewIsSaved(true);
            }
          }}
          onDownloadPdf={() => {
            void handleDownloadBillPdf(previewIsSaved ? previewBill : undefined);
          }}
          onShareWhatsApp={() => {
            void handleShareBillWhatsApp(previewIsSaved ? previewBill : undefined);
          }}
          onOpenCustomerChat={() => handleOpenCustomerChat(previewBill)}
          onCopyMessage={() => {
            void handleCopyBillMessage(previewBill);
          }}
          onCreateNewBill={resetToNewBill}
        />
      )}

      {/* Bill History Modal */}
      {showHistory && (
        <BillHistory
          bills={bills}
          currencySymbol={settings.currencySymbol}
          onClose={() => setShowHistory(false)}
          onViewBill={(bill) => {
            setShowHistory(false);
            setShareNotice(null);
            setPreviewBill(bill);
            setPreviewIsSaved(true);
          }}
          onDownloadBillPdf={(bill) => {
            void handleDownloadBillPdf(bill);
          }}
          onShareBillWhatsApp={(bill) => {
            setShowHistory(false);
            setPreviewBill(bill);
            setPreviewIsSaved(true);
            void handleShareBillWhatsApp(bill);
          }}
          onDuplicateBill={handleDuplicateBill}
          onDeleteBill={handleDeleteBillRequest}
          onExportBackup={handleExportBackup}
          onImportBackup={(file) => {
            void handleImportBackup(file);
          }}
        />
      )}

      {/* Shop Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Confirmation Dialog */}
      {confirmState && (
        <ConfirmDialog
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          destructive={confirmState.destructive}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}
    </div>
  );
}

export default App;
