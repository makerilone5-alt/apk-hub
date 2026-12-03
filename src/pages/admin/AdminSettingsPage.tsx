import { useEffect, useState } from 'react';
import { Check, ImagePlus, Save } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { Toast } from '../../components/ui/Toast';
import { useToast } from '../../hooks/useToast';
import { getSiteSettings, updateSiteSettings, uploadSiteLogo, type SiteSettings } from '../../services/apiService';

const defaults: SiteSettings = {
  site_name: 'Uakasha APK Hub',
  tagline: 'Download Trusted APKs — Fast & Free',
  description: 'Browse our curated collection of APKs. Always updated, always safe.',
  logo_url: null,
  accent_color: '#2563eb',
  footer_text: '© 2025 Uakasha APK Hub',
  show_requests: true,
};

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const { toast, showToast, dismissToast } = useToast();

  useEffect(() => {
    getSiteSettings().then(setSettings).catch((error) => showToast(error instanceof Error ? error.message : 'Could not load settings', 'error')).finally(() => setLoading(false));
  }, []);

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const handleLogo = async (file?: File) => {
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadSiteLogo(file);
      update('logo_url', url);
      showToast('Logo uploaded. Save settings to publish it.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Logo upload failed', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    if (!settings.site_name.trim()) {
      showToast('Please enter a website name.', 'error');
      return;
    }
    setSaving(true);
    try {
      const saved = await updateSiteSettings(settings);
      setSettings(saved);
      showToast('Website settings saved successfully.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const fieldClass = 'w-full rounded-lg border border-border bg-surface px-3 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';
  const labelClass = 'block mb-1.5 font-label text-label-sm text-text-secondary';

  return (
    <AdminShell activeSection="settings" mobileTitle="Website ki Settings">
      <div className="p-md md:p-xl max-w-3xl flex flex-col gap-lg">
        <div>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-text-primary">Website ki Settings</h1>
          <p className="mt-1 font-body text-body-sm text-text-secondary">Website ka naam, logo, rang aur home page ka matn tabdeel karein.</p>
        </div>

        <section className="bg-surface border border-border rounded-xl p-md md:p-lg flex flex-col gap-md">
          <h2 className="font-title text-title-lg text-text-primary">Website ki Pehchan</h2>
          <div>
            <label className={labelClass}>Website ka naam</label>
            <input className={fieldClass} maxLength={80} value={settings.site_name} onChange={(e) => update('site_name', e.target.value)} placeholder="Apni website ka naam likhein" />
          </div>
          <div>
            <label className={labelClass}>Website ka Logo</label>
            <div className="flex items-center gap-md flex-wrap">
              {settings.logo_url ? <img src={settings.logo_url} alt="Website ka Logo preview" className="w-16 h-16 rounded-xl object-contain border border-border bg-page-bg p-1" /> : <div className="w-16 h-16 rounded-xl border border-dashed border-border bg-page-bg flex items-center justify-center text-text-muted"><ImagePlus size={24} /></div>}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-dim font-label text-label-sm cursor-pointer">
                <ImagePlus size={17} /> {uploadingLogo ? 'Uploading…' : 'Upload logo'}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" disabled={uploadingLogo} onChange={(e) => { void handleLogo(e.target.files?.[0]); e.currentTarget.value = ''; }} />
              </label>
              {settings.logo_url && <button type="button" onClick={() => update('logo_url', null)} className="text-label-sm text-error">Logo hata dein</button>}
            </div>
            <p className="mt-1 text-label-sm text-text-muted">PNG, JPG, SVG ya WebP file, zyada se zyada 5 MB.</p>
          </div>
          <div>
            <label className={labelClass}>Website ka rang</label>
            <div className="flex items-center gap-sm">
              <input type="color" value={settings.accent_color} onChange={(e) => update('accent_color', e.target.value)} className="w-12 h-11 rounded border border-border bg-surface p-1 cursor-pointer" />
              <input className={fieldClass} value={settings.accent_color} maxLength={7} onChange={(e) => update('accent_color', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="bg-surface border border-border rounded-xl p-md md:p-lg flex flex-col gap-md">
          <h2 className="font-title text-title-lg text-text-primary">Home Page ka Matn</h2>
          <div>
            <label className={labelClass}>Bari Surkhi</label>
            <input className={fieldClass} maxLength={180} value={settings.tagline} onChange={(e) => update('tagline', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Mukhtasar Tafseel</label>
            <textarea className={fieldClass} rows={3} maxLength={300} value={settings.description} onChange={(e) => update('description', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Neeche dikhne wala Matn</label>
            <input className={fieldClass} maxLength={120} value={settings.footer_text} onChange={(e) => update('footer_text', e.target.value)} />
          </div>
          <label className="flex items-center gap-sm font-body text-body-sm text-text-primary">
            <input type="checkbox" checked={settings.show_requests} onChange={(e) => update('show_requests', e.target.checked)} className="w-4 h-4 accent-primary" />
            Show “Request APK” option on the website
          </label>
        </section>

        <div className="flex items-center justify-between gap-sm">
          <p className="text-label-sm text-text-muted">Save karne ke baad tabdeeliyan website par nazar aayengi.</p>
          <button type="button" disabled={loading || saving || uploadingLogo} onClick={handleSave} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-on-primary font-label text-label-lg disabled:opacity-50">
            {saving ? 'Save ho raha hai…' : <><Save size={17} /> Tabdeeliyan Save Karein</>}
          </button>
        </div>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onDismiss={dismissToast} />}
    </AdminShell>
  );
}
