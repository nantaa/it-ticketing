'use client';

import { Loader2, TriangleAlert } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-sm bg-white border border-[#DCE1E7] rounded-xl shadow-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          {danger && (
            <span className="w-9 h-9 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center flex-shrink-0">
              <TriangleAlert className="w-4 h-4" />
            </span>
          )}
          <div className="min-w-0">
            <h3 id="confirm-dialog-title" className="text-sm font-semibold text-[#111827]">
              {title}
            </h3>
            <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-9 px-4 rounded-md border border-[#DCE1E7] bg-white text-xs font-medium text-[#374151] hover:bg-[#F6F7F9] transition-colors disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`h-9 px-4 rounded-md text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 ${
              danger
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#0F3D6E] hover:bg-[#0B2E54]'
            }`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

