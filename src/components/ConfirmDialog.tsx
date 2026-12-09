import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  title,
  message,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#242021]/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#E7DFD7] bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              destructive
                ? 'bg-red-50 text-red-600'
                : 'bg-[#FAF8F6] text-[#5C1827]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3
              id="confirm-dialog-title"
              className="font-brand text-xl font-semibold text-[#3E131D]"
            >
              {title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#756B69] sm:text-sm">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-xl border border-[#DDD4CC] bg-white px-4 text-xs font-semibold text-[#544C4A] hover:bg-[#FAF8F6] sm:text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-10 rounded-xl px-4 text-xs font-semibold text-white sm:text-sm ${
              destructive
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#4E1522] hover:bg-[#3E131D]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
