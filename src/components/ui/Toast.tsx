import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-sm px-4 py-3 rounded-xl border shadow-lg max-w-[24rem] ${
        isError
          ? 'bg-error-bg border-error/30 text-error'
          : 'bg-success-bg border-accent/30 text-accent-dark'
      }`}
    >
      {isError ? <AlertCircle size={18} className="shrink-0" /> : <CheckCircle2 size={18} className="shrink-0" />}
      <span className="font-label text-label-lg flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
      >
        <X size={16} />
      </button>
    </div>
  );
}
