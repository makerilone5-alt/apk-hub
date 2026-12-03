export function ProgressBar({
  progress,
  label,
  subLabel,
  onCancel,
}: {
  progress: number;
  label: string;
  subLabel?: string;
  onCancel?: () => void;
}) {
  const clamped = Math.max(0, Math.min(100, progress));
  return (
    <div className="p-md rounded-lg bg-surface-dim border border-border flex flex-col gap-xs">
      <div className="flex items-center justify-between text-label-sm">
        <span className="font-mono text-text-primary truncate pr-2">{label}</span>
        <span className="text-primary font-semibold tabular-nums">{clamped}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-150"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {(subLabel || onCancel) && (
        <div className="flex items-center justify-between text-label-sm text-text-secondary">
          <span className="tabular-nums">{subLabel}</span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-error font-medium hover:underline cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
