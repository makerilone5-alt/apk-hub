import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { Spinner } from '../../components/ui/Spinner';
import { getApkDownloadLogs, type ApkDownloadLog } from '../../services/apiService';
import { formatDate } from '../../utils/formatters';

export function AdminDownloadsPage() {
  const [logs, setLogs] = useState<ApkDownloadLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try { setLogs(await getApkDownloadLogs()); }
    catch (err) { setError(err instanceof Error ? err.message : 'Download ka record nahi mil saka.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  return (
    <AdminShell activeSection="downloads" mobileTitle="Download karne walon ke naam">
      <div className="p-md md:p-xl flex flex-col gap-lg">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-md md:text-headline-lg text-text-primary">Download karne walon ke naam</h1>
            <p className="mt-1 text-sm text-text-secondary">Jin logon ne APK download ki, un ke naam aur tafseel</p>
          </div>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-surface text-text-primary disabled:opacity-60">
            <RefreshCw size={16}/> Refresh karein
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface border border-border rounded-xl p-4">
            <p className="text-sm text-text-secondary">Kul records</p>
            <p className="text-2xl font-semibold text-text-primary">{loading ? '—' : logs.length}</p>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4">
            <p className="text-sm text-text-secondary">Naya tareen record</p>
            <p className="text-sm font-semibold text-text-primary">{logs[0] ? formatDate(logs[0].created_at) : '—'}</p>
          </div>
        </div>
        {error && <div className="p-4 rounded-xl bg-error-bg border border-error/30 text-error">{error}</div>}
        <section className="bg-surface border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <Download size={18}/><h2 className="font-semibold text-text-primary">Download karne walon ke naam</h2>
          </div>
          {loading ? <div className="p-8 flex justify-center"><Spinner size={24}/></div> : logs.length === 0 ? (
            <p className="p-8 text-center text-sm text-text-secondary">Abhi koi download record mojood nahi.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface-dim text-text-secondary">
                  <tr><th className="px-4 py-3">Naam</th><th className="px-4 py-3">APK</th><th className="px-4 py-3">Version</th><th className="px-4 py-3">Zariya</th><th className="px-4 py-3">Tareekh / Waqt</th></tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {logs.map((log) => <tr key={log.id}>
                    <td className="px-4 py-3 font-semibold text-text-primary whitespace-nowrap">{log.visitor_name}</td>
                    <td className="px-4 py-3 text-text-primary">{log.apk?.name || 'Delete shuda APK'}</td>
                    <td className="px-4 py-3 text-text-secondary">{log.version?.version_number || '—'}</td>
                    <td className="px-4 py-3 text-text-secondary">{log.source === 'drive' ? 'Google Drive' : 'Website'}</td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDate(log.created_at)}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
