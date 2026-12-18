import React from 'react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141819]/65 backdrop-blur-sm p-4">
      <div className="bg-popover rounded-3xl border border-border max-w-md w-full p-6 shadow-2xl space-y-4">
        <h3 className="text-lg font-extrabold tracking-tight text-foreground">{title}</h3>
        <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-full bg-secondary hover:bg-border text-foreground transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-bold rounded-full bg-[var(--status-error)] hover:opacity-90 text-white transition-colors cursor-pointer shadow-xs"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
