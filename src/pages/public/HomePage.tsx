import { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, PackageOpen, Search } from 'lucide-react';
import type { ApkWithLatest } from '../../types';
import { getPublishedApks, getSiteSettings, type SiteSettings } from '../../services/apiService';
import { filterApksByQuery } from '../../utils/apkRules';
import { PublicShell } from '../../components/layout/PublicShell';
import { ApkCard } from '../../components/apk/ApkCard';
import { SkeletonCard } from '../../components/ui/SkeletonCard';
import { AiThinkingAdvisorModal } from '../../components/apk/AiThinkingAdvisorModal';

export function HomePage() {
  const [apks, setApks] = useState<ApkWithLatest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  const loadApks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPublishedApks();
      setApks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kuch masla ho gaya. Barah-e-karam page dobara kholen.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApks();
    getSiteSettings().then((settings) => {
      setSiteSettings(settings);
      document.title = settings.site_name;
    }).catch(() => undefined);
  }, []);

  const filteredApks = useMemo(() => filterApksByQuery(apks, searchQuery), [apks, searchQuery]);

  const catalogContext = useMemo(() => {
    return apks
      .map(
        (a) =>
          `- ${a.name} (${a.category}, ${a.latest_version?.version_number || 'v1.0'}, ${
            a.latest_version?.file_size_mb || '?'
          } MB): ${a.short_description}`,
      )
      .join('\n');
  }, [apks]);

  return (
    <PublicShell>
      <main className="flex-1">
        {/* Hero & Search Section */}
        <section className="md:bg-surface md:border-b md:border-border pt-lg pb-sm md:py-2xl px-md md:px-xl">
          <div className="max-w-3xl mx-auto md:text-center flex flex-col md:items-center gap-md">
            <div className="flex flex-col gap-xs">
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-text-primary text-balance">
                {siteSettings?.tagline || 'Download Trusted APKs — Fast & Free'}
              </h1>
              <p className="font-body text-body-sm md:text-body-md text-text-secondary md:max-w-prose text-pretty">
                {siteSettings?.description || 'Browse our curated collection of APKs. Always updated, always safe.'}
              </p>
            </div>

            <div className="w-full max-w-[36rem] mt-xs md:mt-sm relative flex items-center">
              <Search
                size={20}
                className="text-text-muted absolute left-3.5 md:left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="APKs Talaash Karein"
                placeholder="APKs Talaash Karein by name, version, or category..."
                className="w-full rounded-lg border border-border bg-surface md:bg-page-bg pl-10 md:pl-11 pr-4 py-3 md:py-3.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div className="flex items-center md:justify-center">
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="inline-flex items-center gap-xs px-3 py-1.5 rounded-lg text-label-sm font-label text-primary hover:bg-primary-soft transition-colors duration-state-change cursor-pointer"
              >
                <BrainCircuit size={15} aria-hidden="true" />
                <span>Compatibility ya safety ke bare mein mashwara chahiye? AI se poochein</span>
              </button>
            </div>
          </div>
        </section>

        {/* APK Directory Grid */}
        <section
          className="max-w-7xl mx-auto px-md md:px-xl py-lg md:py-2xl"
          aria-label="APK Directory"
        >
          {error && (
            <div className="mb-lg p-md rounded-xl bg-error-bg border border-error/30 text-error flex items-center justify-between gap-md">
              <span className="font-body text-body-sm">{error}</span>
              <button
                type="button"
                onClick={loadApks}
                className="px-3 py-1.5 rounded-lg bg-surface border border-error/30 text-error font-label text-label-sm cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md lg:gap-lg">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : apks.length === 0 ? (
            <div className="bg-surface border border-border rounded-xl p-2xl text-center flex flex-col items-center gap-sm">
              <div className="w-14 h-14 rounded-full bg-surface-container text-text-secondary flex items-center justify-center">
                <PackageOpen size={28} aria-hidden="true" />
              </div>
              <h2 className="font-title text-title-lg text-text-primary">
                No APKs available yet. Check back soon!
              </h2>
              <p className="font-body text-body-sm text-text-secondary">
                Looking for a specific Android app? Submit a request and we&apos;ll review it.
              </p>
            </div>
          ) : filteredApks.length === 0 ? (
            <div className="bg-surface border border-border rounded-xl p-2xl text-center flex flex-col items-center gap-sm">
              <div className="w-12 h-12 rounded-full bg-surface-container text-text-secondary flex items-center justify-center">
                <Search size={24} aria-hidden="true" />
              </div>
              <h2 className="font-title text-title-lg text-text-primary">
                No results for &lsquo;{searchQuery}&rsquo;
              </h2>
              <p className="font-body text-body-sm text-text-secondary">
                Try another app name, or request it on our Request APK page.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-xs px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-dim font-label text-label-sm text-text-primary cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md lg:gap-lg items-stretch">
              {filteredApks.map((apk) => (
                <ApkCard key={apk.id} apk={apk} />
              ))}
            </div>
          )}
        </section>
      </main>

      <AiThinkingAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        title="AI APK Compatibility aur Safety Mashwara"
        context={catalogContext}
        mode="public-advisor"
        suggestedQueries={[
          'Which media APKs in the catalog work best on low-RAM Android devices?',
          'What should I check before enabling Unknown Sources on Android 14?',
        ]}
      />
    </PublicShell>
  );
}
