export function SkeletonCard() {
  return (
    <div className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-md animate-pulse">
      <div className="flex items-start gap-md">
        <div className="w-16 h-16 rounded-xl bg-surface-container shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-2/3 rounded bg-surface-container" />
          <div className="h-4 w-full rounded bg-surface-container" />
          <div className="h-4 w-4/5 rounded bg-surface-container" />
        </div>
      </div>
      <div className="flex items-center gap-sm">
        <div className="h-6 w-16 rounded-full bg-surface-container" />
        <div className="h-4 w-12 rounded bg-surface-container" />
        <div className="h-4 w-24 rounded bg-surface-container" />
      </div>
      <div className="flex items-center gap-sm pt-sm border-t border-border-subtle">
        <div className="h-10 flex-1 rounded-lg bg-surface-container" />
        <div className="h-10 w-10 rounded-lg bg-surface-container" />
      </div>
    </div>
  );
}
