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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141416]/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl border border-[#E5DFD3] max-w-md w-full p-6 shadow-2xl space-y-4">
        <h3 className="text-lg font-extrabold tracking-tight text-[#141416]">{title}</h3>
        <p className="text-sm text-[#66635B] leading-relaxed">{description}</p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold rounded-full bg-[#EFECE4] hover:bg-[#E5DFD3] text-[#141416] transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-bold rounded-full bg-[#E14D2A] hover:bg-[#C93F1E] text-white transition-colors cursor-pointer shadow-xs"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
