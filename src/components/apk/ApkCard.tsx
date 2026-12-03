import { Link } from 'react-router-dom';
import { Download Karein, Share2 } from 'lucide-react';
import type { ApkWithLatest } from '../../types';
import { ApkIcon } from './ApkIcon';
import { Badge } from '../ui/Badge';
import { formatCompactDownload Kareins, formatFileSize } from '../../utils/formatters';
import { isNewApk } from '../../utils/apkRules';
import { generateWhatsAppShareUrl } from '../../utils/whatsapp';

interface ApkCardProps {
  apk: ApkWithLatest;
}

export function ApkCard({ apk }: ApkCardProps) {
  const isNew = isNewApk(apk.created_at);
  const versionText = apk.latest_version?.version_number || 'v1.0.0';
  const sizeText = formatFileSize(apk.latest_version?.file_size_mb);
  const downloadsText = formatCompactDownload Kareins(apk.total_downloads);

  const handleShare karein = () => {
    const url = `${window.location.origin}/apk/${apk.id}`;
    window.open(generateWhatsAppShareUrl(apk.name, url), '_blank', 'noopener,noreferrer');
  };

  return (
    <article
      data-testid="apk-card"
      className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col justify-between gap-md h-full"
    >
      <Link to={`/apk/${apk.id}`} className="flex flex-col gap-md group">
        <div className="flex items-start gap-md">
          <ApkIcon apk={apk} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-sm flex-wrap">
              <h2 className="font-title text-title-md md:text-title-lg text-text-primary group-hover:text-primary transition-colors duration-state-change">
                {apk.name}
              </h2>
              {isNew && <Badge variant="success">NEW</Badge>}
            </div>
            <p className="hidden md:block font-body text-body-sm text-text-secondary mt-1 line-clamp-2">
              {apk.short_description}
            </p>
            <div className="flex md:hidden items-center gap-sm flex-wrap mt-1.5">
              <Badge variant="mono">{versionText}</Badge>
              <span className="font-body text-body-sm text-text-secondary tabular-nums">
                {sizeText}
              </span>
              <span className="font-body text-label-sm text-text-muted tabular-nums">
                {downloadsText}
              </span>
            </div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-sm flex-wrap">
          <Badge variant="mono">{versionText}</Badge>
          <span className="font-body text-body-sm text-text-secondary tabular-nums">
            {sizeText}
          </span>
          <span className="font-body text-body-sm text-text-muted tabular-nums">
            {downloadsText}
          </span>
        </div>
      </Link>

      <footer className="flex items-center gap-sm md:pt-sm md:border-t md:border-border-subtle">
        <Link
          to={`/apk/${apk.id}`}
          className="flex-1 inline-flex items-center justify-center gap-sm px-4 py-2.5 rounded-lg bg-accent-dark hover:bg-accent text-on-primary font-label text-label-lg transition-colors duration-state-change"
        >
          <Download Karein size={18} aria-hidden="true" />
          <span>Download Karein</span>
        </Link>
        <button
          type="button"
          onClick={handleShare}
          aria-label={`Share karein ${apk.name} on WhatsApp`}
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface hover:bg-surface-dim text-text-secondary border border-border transition-colors duration-state-change cursor-pointer shrink-0"
        >
          <Share2 size={18} aria-hidden="true" />
        </button>
      </footer>
    </article>
  );
}
