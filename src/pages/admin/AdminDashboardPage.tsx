import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ApkRequest, ApkWithLatest, DashboardStats } from '../../types';
import {
  deleteApk,
  getAllApks,
  getAllRequests,
  getDashboardStats,
} from '../../services/apiService';
import { AdminShell } from '../../components/layout/AdminShell';
import { ApkIcon } from '../../components/apk/ApkIcon';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatNumber } from '../../utils/formatters';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [apks, setApks] = useState<ApkWithLatest[]>([]);
  const [requests, setRequests] = useState<ApkRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApkWithLatest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { toast, showToast, dismissToast } = useToast();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, apksRes, requestsRes] = await Promise.all([
        getDashboardStats(),
        getAllApks(),
        getAllRequests(),
      ]);
      setStats(statsRes);
      setApks(apksRes);
      setRequests(requestsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteApk(deleteTarget.id);
      setApks((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      const nextStats = await getDashboardStats();
      setStats(nextStats);
      showToast(`Deleted ${deleteTarget.name}`, 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell activeSection="dashboard" mobileTitle="Uakasha Admin">
      <div className="p-md md:p-xl flex flex-col gap-lg md:gap-xl">
        <div className="flex items-center justify-between">
          <h1 className="font-headline text-headline-md md:text-headline-lg text-text-primary">
            Dashboard
          </h1>
          <Link
            to="/admin/upload"
            className="hidden md:inline-flex items-center gap-sm px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-on-primary font-label text-label-lg transition-colors duration-state-change"
          >
            <Plus size={18} aria-hidden="true" />
            <span>APK Upload Karein</span>
          </Link>
        </div>

        {error && (
          <div className="p-md rounded-xl bg-error-bg border border-error/30 text-error font-body text-body-sm">
            {error}
          </div>
        )}

        {/* 4 Stat Cards */}
        <section
          className="grid grid-cols-2 lg:grid-cols-4 gap-sm md:gap-md"
          aria-label="Overview stats"
        >
          <article className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            <span className="font-label text-label-sm text-text-secondary">Kul APKs</span>
            <p className="font-headline text-headline-md md:text-headline-lg text-text-primary tabular-nums mt-1">
              {loading ? '—' : formatNumber(stats?.totalApks ?? 0)}
            </p>
          </article>
          <article className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            <span className="font-label text-label-sm text-text-secondary">Kul Downloads</span>
            <p className="font-headline text-headline-md md:text-headline-lg text-text-primary tabular-nums mt-1">
              {loading ? '—' : formatNumber(stats?.totalDownloads ?? 0)}
            </p>
          </article>
          <article className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            <span className="font-label text-label-sm text-text-secondary">Baaki Darkhwastein</span>
            <p className="font-headline text-headline-md md:text-headline-lg text-primary tabular-nums mt-1">
              {loading ? '—' : formatNumber(stats?.pendingRequests ?? 0)}
            </p>
          </article>
          <article className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            <span className="font-label text-label-sm text-text-secondary">Istemaal Shuda Storage</span>
            <p className="font-headline text-title-md md:text-headline-md text-text-primary tabular-nums mt-1">
              {loading ? '—' : `${stats?.storageUsedMb ?? 0} MB`}{' '}
              <span className="font-body text-label-sm md:text-body-sm text-text-muted font-normal">
                / 1 GB
              </span>
            </p>
          </article>
        </section>

        {/* Recent APKs Section */}
        <section id="apks" className="flex flex-col gap-sm md:gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title md:font-headline text-title-lg md:text-headline-sm text-text-primary">
              Recent APKs
            </h2>
            <Link
              to="/admin/upload"
              className="md:hidden font-label text-label-sm text-primary"
            >
              + Add Nayi
            </Link>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-surface border border-border rounded-xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-dim border-b border-border">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider"
                  >
                    Icon
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider"
                  >
                    Name
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider"
                  >
                    Version
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider"
                  >
                    Downloads
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-text-secondary text-body-sm">
                      Loading APKs...
                    </td>
                  </tr>
                ) : apks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-text-secondary text-body-sm">
                      No APKs uploaded yet.
                    </td>
                  </tr>
                ) : (
                  apks.map((apk) => (
                    <tr key={apk.id} className="hover:bg-surface-dim">
                      <td className="px-4 py-3">
                        <ApkIcon apk={apk} size="sm" />
                      </td>
                      <td className="px-4 py-3 font-title text-body-sm font-semibold text-text-primary">
                        {apk.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm text-text-secondary">
                        {apk.latest_version?.version_number || '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-text-primary tabular-nums">
                        {formatNumber(apk.total_downloads)}
                      </td>
                      <td className="px-4 py-3">
                        {apk.is_published ? (
                          <Badge variant="success">Shaya Shuda</Badge>
                        ) : (
                          <Badge variant="neutral">Masooda</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-xs">
                          <Link
                            to={`/admin/apk/${apk.id}/edit`}
                            aria-label={`Edit ${apk.name}`}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-primary hover:bg-primary-soft"
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(apk)}
                            aria-label={`Delete ${apk.name}`}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-error hover:bg-error-bg cursor-pointer"
                          >
                            <Trash2 size={17} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden flex flex-col gap-sm">
            {apks.map((apk) => (
              <div
                key={apk.id}
                className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex items-center justify-between gap-sm"
              >
                <div className="flex items-center gap-sm min-w-0">
                  <ApkIcon apk={apk} size="sm" />
                  <div className="min-w-0">
                    <p className="font-title text-body-sm font-semibold text-text-primary truncate">
                      {apk.name}
                    </p>
                    <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                      {apk.latest_version?.version_number || '—'} ·{' '}
                      {formatNumber(apk.total_downloads)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-xs shrink-0">
                  {apk.is_published ? (
                    <Badge variant="success">Shaya Shuda</Badge>
                  ) : (
                    <Badge variant="neutral">Masooda</Badge>
                  )}
                  <Link
                    to={`/admin/apk/${apk.id}/edit`}
                    aria-label={`Edit ${apk.name}`}
                    className="p-1.5 text-text-secondary hover:text-primary"
                  >
                    <Pencil size={17} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Requests Section */}
        <section className="flex flex-col gap-sm md:gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title md:font-headline text-title-lg md:text-headline-sm text-text-primary">
              Recent Requests
            </h2>
            <Link
              to="/admin/requests"
              className="font-label text-label-sm md:text-label-lg text-primary hover:underline"
            >
              View all requests
            </Link>
          </div>

          <div className="bg-surface border border-border rounded-xl divide-y divide-border-subtle shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
            {requests.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="px-md py-3.5 flex items-center justify-between gap-md"
              >
                <div className="flex flex-col md:flex-row md:items-center md:gap-md">
                  <span className="font-title text-body-sm font-semibold text-text-primary">
                    {req.app_name}
                  </span>
                  <span className="font-body text-label-sm md:text-body-sm text-text-secondary tabular-nums">
                    {formatDate(req.created_at)}
                  </span>
                </div>
                {req.status === 'new' ? (
                  <Badge variant="primary">Nayi</Badge>
                ) : (
                  <Badge variant="neutral">Jaiza Liya Gaya</Badge>
                )}
              </div>
            ))}
            {!loading && requests.length === 0 && (
              <div className="px-md py-6 text-center text-body-sm text-text-secondary">
                No requests yet.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name || 'APK'}?`}
      >
        <p className="font-body text-body-sm text-text-secondary">
          Delete {deleteTarget?.name}? This cannot be undone and will permanently remove all versions
          and uploaded files.
        </p>
        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirmDelete}
            className="px-4 py-2 rounded-lg bg-error text-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={dismissToast} />
    </AdminShell>
  );
}
