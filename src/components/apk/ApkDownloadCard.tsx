import { AlertTriangle, Download, HardDrive, Share2 } from 'lucide-react';
import type { ApkVersion, ApkWithLatest } from '../../types';
import { formatDate, formatFileSize, formatNumber } from '../../utils/formatters';

interface ApkDownloadCardProps {
  apk: ApkWithLatest;
  latestVersion: ApkVersion | null;
  downloading: boolean;
  onDownloadSupabase: () => void;
  onDownloadDrive: () => void;
  onShareWhatsApp: () => void;
}

export function ApkDownloadCard({
  apk,
  latestVersion,
  downloading,
  onDownloadSupabase,
  onDownloadDrive,
  onShareWhatsApp,
}: ApkDownloadCardProps) {
  const hasFile = Boolean(latestVersion?.file_url);
  const hasDrive = Boolean(latestVersion?.drive_url);

  return (
    <div className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-md md:gap-lg">
      <div className="grid grid-cols-2 gap-sm md:gap-md pb-md border-b border-border-subtle">
        <div>
          <span className="block font-label text-label-sm text-text-secondary">Version</span>
          <span className="font-mono text-mono-sm md:text-title-md text-text-primary font-semibold">
            {latestVersion?.version_number || 'v1.0.0'}
          </span>
        </div>
        <div>
          <span className="block font-label text-label-sm text-text-secondary">File Size</span>
          <span className="font-title text-body-sm md:text-title-md text-text-primary font-semibold tabular-nums">
            {formatFileSize(latestVersion?.file_size_mb)}
          </span>
        </div>
        <div>
          <span className="block font-label text-label-sm text-text-secondary">Updated</span>
          <span className="font-body text-body-sm text-text-primary tabular-nums">
            {formatDate(latestVersion?.release_date || apk.updated_at)}
          </span>
        </div>
        <div>
          <span className="block font-label text-label-sm text-text-secondary">Downloads</span>
          <span
            data-testid="apk-total-downloads"
            className="font-body text-body-sm text-text-primary tabular-nums"
          >
            {formatNumber(apk.total_downloads)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-sm">
        {hasFile && (
          <button
            type="button"
            disabled={downloading}
            onClick={onDownloadSupabase}
            className="w-full inline-flex items-center justify-center gap-sm px-5 md:px-6 py-3 md:py-3.5 rounded-lg bg-accent-dark hover:bg-accent text-on-primary font-label text-label-lg transition-colors duration-state-change disabled:opacity-60 cursor-pointer"
          >
            <Download size={20} aria-hidden="true" />
            <span>Download APK</span>
          </button>
        )}

        {hasDrive && (
          <button
            type="button"
            disabled={downloading}
            onClick={onDownloadDrive}
            className={`w-full inline-flex items-center justify-center gap-sm px-5 md:px-6 py-2.5 md:py-3 rounded-lg font-label text-label-lg transition-colors duration-state-change disabled:opacity-60 cursor-pointer ${
              hasFile
                ? 'bg-surface hover:bg-surface-dim text-text-primary border border-border'
                : 'bg-accent-dark hover:bg-accent text-on-primary'
            }`}
          >
            <HardDrive size={20} className={hasFile ? 'text-primary' : ''} aria-hidden="true" />
            <span>Download via Google Drive</span>
          </button>
        )}

        <button
          type="button"
          onClick={onShareWhatsApp}
          className="w-full inline-flex items-center justify-center gap-sm px-5 md:px-6 py-2.5 md:py-3 rounded-lg bg-success-bg hover:bg-surface-container text-accent-dark font-label text-label-lg transition-colors duration-state-change cursor-pointer"
        >
          <Share2 size={20} aria-hidden="true" />
          <span>Share on WhatsApp</span>
        </button>
      </div>

      <div className="flex items-start gap-sm p-3 md:p-md rounded-lg bg-warning-bg border border-warning/30">
        <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden="true" />
        <p className="font-body text-label-sm md:text-body-sm text-text-primary">
          Only download APKs you trust. Enable &lsquo;Unknown Sources&rsquo; in settings.
        </p>
      </div>
    </div>
  );
}
