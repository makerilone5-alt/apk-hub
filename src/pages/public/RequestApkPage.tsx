import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitApkRequest } from '../../services/apiService';
import { validateApkRequestInput } from '../../utils/apkRules';
import { PublicShell } from '../../components/layout/PublicShell';
import { Button } from '../../components/ui/Button';

const CATEGORIES = ['Social', 'Media', 'Games', 'Productivity', 'Tools', 'Other'];

export function RequestApkPage() {
  const [appNaam, setAppNaam] = useState('');
  const [category, setCategory] = useState('Productivity');
  const [storeLink, setStoreLink] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validateApkRequestInput({
      app_name: appNaam,
      category,
      store_link: storeLink,
      notes,
    });

    if (!validation.valid) {
      setError(validation.error || 'Please check your input.');
      return;
    }

    setSubmitting(true);
    try {
      await submitApkRequest({
        app_name: appNaam.trim(),
        category,
        store_link: storeLink.trim() || null,
        notes: notes.trim() || null,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kuch masla ho gaya. Dobara koshish karein.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setAppNaam('');
    setCategory('Productivity');
    setStoreLink('');
    setNotes('');
    setError(null);
    setSubmitted(false);
  };

  return (
    <PublicShell>
      <main className="flex-1 px-md md:px-xl py-lg md:py-2xl flex items-start md:items-center justify-center">
        <div className="w-full max-w-[560px] bg-surface border border-border rounded-xl p-md md:p-xl shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
          <div className="mb-lg">
            <h1 className="font-headline text-headline-md md:text-headline-lg text-text-primary">
              APK ki darkhwast bhejein
            </h1>
            <p className="font-body text-body-sm md:text-body-md text-text-secondary mt-1.5 text-pretty">
              Apni APK nahi mil rahi? Humein batayein, hum shamil karne ki koshish karein ge.
            </p>
          </div>

          {submitted ? (
            <div className="py-xl text-center flex flex-col items-center gap-md">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-success-bg text-accent-dark flex items-center justify-center">
                <CheckCircle2 size={30} aria-hidden="true" />
              </div>
              <h2 className="font-headline text-title-md md:text-headline-sm text-text-primary">
                Darkhwast bhej di gayi! Hum jald iska jaiza lein ge.
              </h2>
              <p className="font-body text-body-sm text-text-secondary">
                Hamari team rozana nayi APK darkhwaston ko check karti hai.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-sm px-5 py-2.5 rounded-lg border border-border text-text-primary hover:bg-surface-dim font-label text-label-lg cursor-pointer"
              >
                Mazeed darkhwast bhejein
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-md" noValidate>
              {error && (
                <div className="p-3 rounded-lg bg-error-bg border border-error/30 text-error font-body text-body-sm">
                  {error}
                </div>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">
                  App ka naam <span className="text-error">*</span>
                </span>
                <input
                  type="text"
                  required
                  value={appNaam}
                  onChange={(e) => setAppNaam(e.target.value)}
                  placeholder="Misal: Nova Launcher Prime"
                  className="w-full rounded-lg border border-border bg-surface px-3.5 md:px-4 py-2.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">App ki category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3.5 md:px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">
                  Play Store / App Store ka link{' '}
                  <span className="text-text-muted font-normal">(Zaroori nahi)</span>
                </span>
                <input
                  type="url"
                  value={storeLink}
                  onChange={(e) => setStoreLink(e.target.value)}
                  placeholder="https://play.google.com/store/apps/..."
                  className="w-full rounded-lg border border-border bg-surface px-3.5 md:px-4 py-2.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">
                  Aap ka paigham / tafseel{' '}
                  <span className="text-text-muted font-normal">(Zaroori nahi)</span>
                </span>
                <textarea
                  rows={4}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Batayein aap ko kaunsa version ya features chahiye..."
                  className="w-full rounded-lg border border-border bg-surface px-3.5 md:px-4 py-2.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <span className="font-label text-label-sm text-text-muted text-right tabular-nums">
                  {notes.length} / 300 characters
                </span>
              </label>

              <Button
                type="submit"
                loading={submitting}
                disabled={!appNaam.trim()}
                className="w-full mt-sm py-3"
              >
                Darkhwast bhejein
              </Button>
            </form>
          )}
        </div>
      </main>
    </PublicShell>
  );
}
