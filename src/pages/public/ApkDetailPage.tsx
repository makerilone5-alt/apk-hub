import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useParams } from 'react-router-dom';
import { BrainCircuit, ChevronDown, ChevronRight, Download, ExternalLink, Share2 } from 'lucide-react';
import type { ApkVersion, ApkWithLatest } from '../../types';
import { getApkById, incrementDownloadCount, recordApkDownload } from '../../services/apiService';
import { PublicShell } from '../../components/layout/PublicShell';
import { ApkIcon } from '../../components/apk/ApkIcon';
import { ApkDownloadCard } from '../../components/apk/ApkDownloadCard';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { AiThinkingAdvisorModal } from '../../components/apk/AiThinkingAdvisorModal';
import { formatDate, formatFileSize } from '../../utils/formatters';
import { generateWhatsAppShareUrl } from '../../utils/whatsapp';
import { extractGoogleDriveFileId } from '../../utils/apkRules';

export function ApkDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [apk, setApk] = useState<ApkWithLatest | null>(null);
  const [versions, setVersions] = useState<ApkVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [mobileVersionsOpen, setMobileVersionsOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [pendingDownload, setPendingDownload] = useState<{ version: ApkVersion; source: 'file' | 'drive' } | null>(null);
  const [visitorName, setVisitorName] = useState('');
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError(null);

    getApkById(id)
      .then((res) => {
        if (!active) return;
        setApk(res.apk);
        setVersions(res.versions);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'APK load nahi ho saki.';
        if (msg.toLowerCase().includes('not found')) {
          setNotFound(true);
        } else {
          setError(msg);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const latestVersion =
    versions.find((v) => v.is_latest) || apk?.latest_version || versions[0] || null;

  const triggerVersionDownload = (version: ApkVersion, source: 'file' | 'drive') => {
    if (source === 'drive') {
      // Open the Google Drive viewer directly in the original tap gesture.
      // This avoids mobile popup blockers and lets the user press Drive's own Download button.
      const rawUrl = version.drive_url || '';
      const fileId = extractGoogleDriveFileId(rawUrl);
      const driveViewUrl = fileId
        ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view?usp=sharing`
        : rawUrl;
      if (!driveViewUrl) {
        setError('This Google Drive link is missing. Please contact the administrator.');
        return;
      }
      const opened = window.open(driveViewUrl, '_blank');
      if (!opened) window.location.assign(driveViewUrl);

      // Log the Drive handoff in the background; do not delay navigation on mobile.
      if (apk) {
        void recordApkDownload({
          visitor_name: 'Google Drive visitor',
          apk_id: apk.id,
          version_id: version.id,
          source: 'drive',
        }).then(() => incrementDownloadCount(version.id))
          .then((updated) => {
            setApk((prev) => prev ? { ...prev, total_downloads: updated.total_downloads } : prev);
            setVersions((prev) => prev.map((v) => v.id === version.id ? updated.version : v));
          })
          .catch(() => undefined);
      }
      return;
    }
    setVisitorName('');
    setNameError('');
    setPendingDownload({ version, source });
  };

  const completeVersionDownload = async (version: ApkVersion, source: 'file' | 'drive', driveWindow: Window | null = null) => {
    if (!apk) return;
    const targetUrl = source === 'drive' ? version.drive_url : version.file_url;
    if (!targetUrl) return;

    setDownloading(true);
    try {
      await recordApkDownload({ visitor_name: visitorName.trim(), apk_id: apk.id, version_id: version.id, source });
    } catch (err) {
      setDownloading(false);
      if (driveWindow && !driveWindow.closed) driveWindow.close();
      setError(err instanceof Error ? err.message : 'Could not save your download details. Please try again.');
      return;
    }
    // Optimistically update counts
    setApk((prev) => (prev ? { ...prev, total_downloads: prev.total_downloads + 1 } : prev));
    setVersions((prev) =>
      prev.map((v) =>
        v.id === version.id ? { ...v, download_count: v.download_count + 1 } : v,
      ),
    );

    try {
      const updated = await incrementDownloadCount(version.id);
      setApk((prev) =>
        prev ? { ...prev, total_downloads: updated.total_downloads } : prev,
      );
      setVersions((prev) =>
        prev.map((v) => (v.id === version.id ? updated.version : v)),
      );
    } catch {
      // Keep optimistic count if background increment fails
    } finally {
      setDownloading(false);
    }

    if (source === 'drive') {
      const fileId = extractGoogleDriveFileId(targetUrl);
      const driveViewUrl = fileId
        ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view?usp=sharing`
        : targetUrl;
      if (driveWindow && !driveWindow.closed) driveWindow.location.href = driveViewUrl;
      else window.location.assign(driveViewUrl);
    } else {
      const anchor = document.createElement('a');
      anchor.href = targetUrl;
      anchor.download = version.file_name || `${apk.name}-${version.version_number}.apk`;
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }
  };

  const handleShare = () => {
    if (!apk) return;
    window.open(
      generateWhatsAppShareUrl(apk.name, window.location.href),
      '_blank',
      'noopener,noreferrer',
    );
  };

  const changelogLines = (latestVersion?.changelog || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <PublicShell
      mobileBackTo="/"
      mobileHeaderTitle={apk?.name || 'APK Details'}
      mobileRightAction={
        apk ? (
          <button
            type="button"
            onClick={handleShare}
            aria-label="WhatsApp par share karein"
            className="w-9 h-9 rounded-lg border border-border bg-surface hover:bg-surface-dim flex items-center justify-center text-text-secondary cursor-pointer shrink-0"
          >
            <Share2 size={18} aria-hidden="true" />
          </button>
        ) : undefined
      }
    >
      <main className="flex-1 max-w-7xl w-full mx-auto px-md md:px-xl py-lg md:py-2xl">
        {loading ? (
          <div className="flex items-center justify-center py-2xl gap-sm text-text-secondary">
            <Spinner size={22} />
            <span className="font-body text-body-md">APK ki tafseel load ho rahi hai...</span>
          </div>
        ) : notFound || !apk ? (
          <div className="bg-surface border border-border rounded-xl p-2xl text-center max-w-[32rem] mx-auto flex flex-col items-center gap-md">
            <h1 className="font-headline text-headline-md text-text-primary">APK nahi mili</h1>
            <p className="font-body text-body-sm text-text-secondary">
              The APK you requested is unavailable or has been unpublished.
            </p>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-on-primary font-label text-label-lg"
            >
              Wapas Jayein to Home
            </Link>
          </div>
        ) : error ? (
          <div className="bg-error-bg border border-error/30 rounded-xl p-lg text-error">
            {error}
          </div>
        ) : (
          <>
            {/* Desktop Page ka rasta */}
            <nav
              aria-label="Page ka rasta"
              className="hidden md:flex items-center gap-sm text-body-sm text-text-secondary mb-lg"
            >
              <Link to="/" className="hover:text-primary">
                Home
              </Link>
              <ChevronRight size={16} aria-hidden="true" />
              <span className="text-text-primary font-medium">{apk.name}</span>
            </nav>

            {/* 60 / 40 Desktop Split & Stacked Mobile */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg lg:gap-xl items-start">
              {/* Mobile Top App Header */}
              <section className="flex md:hidden items-center gap-md">
                <ApkIcon apk={apk} size="xl" />
                <div className="min-w-0 flex-1">
                  <h1 className="font-headline text-headline-md text-text-primary">{apk.name}</h1>
                  <p className="font-body text-body-sm text-text-secondary">{apk.developer}</p>
                  <div className="flex items-center gap-xs flex-wrap mt-2">
                    <Badge variant="primary">{apk.category}</Badge>
                    {apk.tags
                      .filter((t) => t !== apk.category)
                      .slice(0, 2)
                      .map((tag) => (
                        <Badge key={tag} variant={tag === 'Free' ? 'success' : 'neutral'}>
                          {tag}
                        </Badge>
                      ))}
                  </div>
                </div>
              </section>

              {/* Mobile Download Card (shown at top on mobile) */}
              <div className="lg:hidden">
                <ApkDownloadCard
                  apk={apk}
                  latestVersion={latestVersion}
                  downloading={downloading}
                  onDownloadSupabase={() =>
                    latestVersion && triggerVersionDownload(latestVersion, 'file')
                  }
                  onDownloadDrive={() =>
                    latestVersion && triggerVersionDownload(latestVersion, 'drive')
                  }
                  onShare KareinWhatsApp={handleShare}
                />
              </div>

              {/* Left Column (60% -> 7 cols) */}
              <div className="lg:col-span-7 flex flex-col gap-lg">
                {/* Desktop App Header + Description */}
                <section className="hidden md:flex bg-surface border border-border rounded-xl p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex-col gap-md">
                  <div className="flex items-start gap-lg">
                    <ApkIcon apk={apk} size="xl" />
                    <div className="flex-1 min-w-0">
                      <h1 className="font-headline text-headline-lg text-text-primary">
                        {apk.name}
                      </h1>
                      <p className="font-body text-body-md text-text-secondary mt-0.5">
                        {apk.developer}
                      </p>
                      <div className="flex items-center gap-sm flex-wrap mt-3">
                        <Badge variant="primary">{apk.category}</Badge>
                        {apk.tags
                          .filter((t) => t !== apk.category)
                          .map((tag) => (
                            <Badge key={tag} variant={tag === 'Free' ? 'success' : 'neutral'}>
                              {tag}
                            </Badge>
                          ))}
                      </div>
                    </div>
                  </div>
                  <p className="font-body text-body-md text-text-secondary max-w-prose text-pretty">
                    {apk.description}
                  </p>
                  <div className="pt-xs">
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="inline-flex items-center gap-xs px-3 py-1.5 rounded-lg bg-primary-soft text-primary hover:bg-primary hover:text-on-primary font-label text-label-sm transition-colors duration-state-change cursor-pointer"
                    >
                      <BrainCircuit size={15} aria-hidden="true" />
                      <span>AI se Android Compatibility aur Safety check karein</span>
                    </button>
                  </div>
                </section>

                {/* Mobile About + What's New Combined Card */}
                <section className="md:hidden bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-md">
                  <div>
                    <h2 className="font-title text-title-md text-text-primary mb-1">
                      About this app
                    </h2>
                    <p className="font-body text-body-sm text-text-secondary text-pretty">
                      {apk.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="mt-sm inline-flex items-center gap-xs px-3 py-1.5 rounded-lg bg-primary-soft text-primary font-label text-label-sm cursor-pointer"
                    >
                      <BrainCircuit size={14} aria-hidden="true" />
                      <span>AI Compatibility Check</span>
                    </button>
                  </div>

                  {changelogLines.length > 0 && (
                    <div className="pt-md border-t border-border-subtle">
                      <h2 className="font-title text-title-md text-text-primary mb-1">
                        What&apos;s New
                      </h2>
                      <ul className="list-disc pl-5 space-y-1 font-body text-body-sm text-text-secondary">
                        {changelogLines.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>

                {/* Desktop What's New Card */}
                {changelogLines.length > 0 && (
                  <section className="hidden md:block bg-surface border border-border rounded-xl p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
                    <h2 className="font-headline text-headline-sm text-text-primary mb-sm">
                      What&apos;s New in {latestVersion?.version_number || 'Latest'}
                    </h2>
                    <ul className="list-disc pl-5 space-y-2 font-body text-body-sm text-text-secondary">
                      {changelogLines.map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Version History Section */}
                <section className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
                  <button
                    type="button"
                    onClick={() => setMobileVersionsOpen((prev) => !prev)}
                    aria-expanded={mobileVersionsOpen}
                    className="md:hidden w-full flex items-center justify-between text-left cursor-pointer"
                  >
                    <h2 className="font-title text-title-md text-text-primary">
                      Version History ({versions.length})
                    </h2>
                    <ChevronDown
                      size={20}
                      className={`text-text-secondary transition-transform duration-surface-enter ${
                        mobileVersionsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <h2 className="hidden md:block font-headline text-headline-sm text-text-primary mb-md">
                    Version History
                  </h2>

                  <div
                    className={`${
                      mobileVersionsOpen ? 'block mt-md' : 'hidden'
                    } md:block divide-y divide-border-subtle`}
                  >
                    {versions.map((ver) => {
                      const hasDirect = Boolean(ver.file_url);
                      const hasDrive = Boolean(ver.drive_url);
                      return (
                        <div
                          key={ver.id}
                          className="py-3 flex items-center justify-between gap-sm"
                        >
                          <div className="flex flex-col md:flex-row md:items-center gap-xs md:gap-md">
                            <span
                              className={`self-start px-2.5 py-0.5 md:py-1 rounded-full font-mono text-mono-sm font-semibold ${
                                ver.is_latest
                                  ? 'bg-success-bg text-accent-dark'
                                  : 'bg-surface-container text-text-primary'
                              }`}
                            >
                              {ver.version_number}
                            </span>
                            <span className="font-body text-label-sm md:text-body-sm text-text-secondary tabular-nums">
                              {formatDate(ver.release_date)}
                              <span className="md:hidden">
                                {' '}
                                · {formatFileSize(ver.file_size_mb)}
                              </span>
                            </span>
                            <span className="hidden md:inline font-body text-body-sm text-text-muted tabular-nums">
                              {formatFileSize(ver.file_size_mb)}
                            </span>
                          </div>

                          <div className="flex items-center gap-xs shrink-0">
                            {hasDirect && (
                              <button
                                type="button"
                                onClick={() => triggerVersionDownload(ver, 'file')}
                                className={`inline-flex items-center gap-xs px-3 py-1.5 rounded-lg font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                                  ver.is_latest
                                    ? 'bg-primary-soft text-primary hover:bg-primary hover:text-on-primary'
                                    : 'bg-surface-container text-text-primary hover:bg-border'
                                }`}
                              >
                                <Download size={15} aria-hidden="true" />
                                <span>Download</span>
                              </button>
                            )}
                            {!hasDirect && hasDrive && (
                              <button
                                type="button"
                                onClick={() => triggerVersionDownload(ver, 'drive')}
                                className="inline-flex items-center gap-xs px-3 py-1.5 rounded-lg bg-surface-container text-text-primary hover:bg-border font-label text-label-sm cursor-pointer"
                              >
                                <ExternalLink size={15} aria-hidden="true" />
                                <span>Drive</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Right Column (40% -> 5 cols on Desktop) */}
              <aside className="hidden lg:block lg:col-span-5 sticky top-24">
                <ApkDownloadCard
                  apk={apk}
                  latestVersion={latestVersion}
                  downloading={downloading}
                  onDownloadSupabase={() =>
                    latestVersion && triggerVersionDownload(latestVersion, 'file')
                  }
                  onDownloadDrive={() =>
                    latestVersion && triggerVersionDownload(latestVersion, 'drive')
                  }
                  onShare KareinWhatsApp={handleShare}
                />
              </aside>
            </div>
          </>
        )}
      </main>

      {pendingDownload && apk && createPortal(
        <div style={{position:'fixed',inset:0,zIndex:100000,display:'grid',placeItems:'center',padding:'16px',background:'rgba(15,23,42,.65)',boxSizing:'border-box',writingMode:'horizontal-tb',direction:'rtl'}} role="dialog" aria-modal="true" aria-labelledby="download-name-title">
          <form onSubmit={(event) => {
            event.preventDefault();
            if (visitorName.trim().length < 2) { setNameError('Please enter your name.'); return; }
            const pending = pendingDownload;
            // Must happen before any await to satisfy mobile Safari/Chrome popup policies.
            const driveWindow = pending.source === 'drive' ? window.open('about:blank', '_blank') : null;
            setPendingDownload(null);
            void completeVersionDownload(pending.version, pending.source, driveWindow);
          }} style={{display:'flex',flexDirection:'column',flexShrink:0,gap:'16px',width:'420px',maxWidth:'calc(100vw - 32px)',minWidth:'280px',maxHeight:'calc(100vh - 32px)',overflowY:'auto',boxSizing:'border-box',padding:'24px',background:'#fff',color:'#0f172a',border:'1px solid #e2e8f0',borderRadius:'16px',boxShadow:'0 24px 60px rgba(0,0,0,.28)',writingMode:'horizontal-tb',direction:'rtl'}}>
            <div>
              <h2 id="download-name-title" style={{fontSize:'20px',fontWeight:700,lineHeight:1.35,margin:0,color:'#0f172a'}}>Enter your name before downloading</h2>
              <p style={{fontSize:'14px',lineHeight:1.5,margin:'8px 0 0',color:'#475569'}}>{apk.name} Enter your name to download this app.</p>
            </div>
            <label style={{fontSize:'14px',fontWeight:600,color:'#0f172a'}} htmlFor="visitor-download-name">Your name</label>
            <input id="visitor-download-name" autoFocus maxLength={80} value={visitorName} onChange={(event) => { setVisitorName(event.target.value); setNameError(''); }} placeholder="Enter your name" style={{display:'block',width:'100%',minWidth:0,boxSizing:'border-box',padding:'12px',fontSize:'16px',color:'#0f172a',background:'#fff',border:'1px solid #cbd5e1',borderRadius:'8px'}} />
            {nameError && <p style={{fontSize:'13px',color:'#dc2626',margin:0}}>{nameError}</p>}
            <div style={{display:'flex',flexWrap:'wrap',gap:'8px',justifyContent:'flex-end'}}>
              <button type="button" onClick={() => setPendingDownload(null)} style={{padding:'10px 16px',borderRadius:'8px',border:'1px solid #cbd5e1',background:'#fff',color:'#0f172a',fontSize:'14px',cursor:'pointer'}}>Cancel</button>
              <button type="submit" style={{padding:'10px 16px',borderRadius:'8px',border:0,background:'#2563eb',color:'#fff',fontSize:'14px',fontWeight:600,cursor:'pointer'}}>Continue to download</button>
            </div>
          </form>
        </div>,
        document.body
      )}
      {apk && (
        <AiThinkingAdvisorModal
          open={advisorOpen}
          onClose={() => setAdvisorOpen(false)}
          title={`AI Mashwara — ${apk.name}`}
          context={`App: ${apk.name}\nDeveloper: ${apk.developer}\nCategory: ${apk.category}\nLatest Version: ${
            latestVersion?.version_number || 'N/A'
          }\nSize: ${formatFileSize(latestVersion?.file_size_mb)}\nDescription: ${
            apk.description
          }\nChangelog:\n${latestVersion?.changelog || 'None'}`}
          mode="public-advisor"
          suggestedQueries={[
            `Is ${apk.name} ${latestVersion?.version_number || ''} compatible with Android 14, and what permissions should I verify?`,
            `How do I safely install ${apk.name} and troubleshoot common installation errors?`,
          ]}
        />
      )}
    </PublicShell>
  );
}
