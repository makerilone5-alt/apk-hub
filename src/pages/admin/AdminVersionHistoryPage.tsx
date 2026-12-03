import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, CloudUpload, Plus } from 'lucide-react';
import type { ApkVersion, ApkWithLatest } from '../../types';
import {
  createVersion,
  deleteVersion,
  getApkById,
  updateVersion,
  uploadApkFile,
} from '../../services/apiService';
import { AdminShell } from '../../components/layout/AdminShell';
import { GoogleDrivePickerPanel } from '../../components/apk/GoogleDrivePickerPanel';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Spinner } from '../../components/ui/Spinner';
import { Toast } from '../../components/ui/Toast';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatFileSize, formatNumber } from '../../utils/formatters';

export function AdminVersionHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const { toast, showToast, dismissToast } = useToast();

  const [apk, setApk] = useState<ApkWithLatest | null>(null);
  const [versions, setVersions] = useState<ApkVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add/Edit Version modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVersion, setEditingVersion] = useState<ApkVersion | null>(null);
  const [versionNumber, setVersionNumber] = useState('');
  const [sourceTab, setSourceTab] = useState<'file' | 'drive'>('file');
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSizeMb, setFileSizeMb] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [changelog, setChangelog] = useState('');
  const [isLatest, setIsLatest] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ApkVersion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadVersions = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getApkById(id);
      setApk(res.apk);
      setVersions(res.versions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVersions();
  }, [id]);

  const openAddModal = () => {
    setEditingVersion(null);
    setVersionNumber('');
    setSourceTab('file');
    setFileUrl(null);
    setStoragePath(null);
    setFileName(null);
    setFileSizeMb('');
    setDriveUrl('');
    setChangelog('');
    setIsLatest(true);
    setModalOpen(true);
  };

  const openEditModal = (ver: ApkVersion) => {
    setEditingVersion(ver);
    setVersionNumber(ver.version_number);
    setSourceTab(ver.download_type === 'drive' ? 'drive' : 'file');
    setFileUrl(ver.file_url);
    setStoragePath(ver.storage_path);
    setFileName(ver.file_name || null);
    setFileSizeMb(ver.file_size_mb !== null ? String(ver.file_size_mb) : '');
    setDriveUrl(ver.drive_url || '');
    setChangelog(ver.changelog || '');
    setIsLatest(ver.is_latest);
    setModalOpen(true);
  };

  const handleUploadFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.apk')) {
      showToast('Only .apk files are accepted.', 'error');
      return;
    }
    setUploading(true);
    setUploadPct(0);
    setFileName(file.name);
    try {
      const { promise } = uploadApkFile(file, setUploadPct);
      const res = await promise;
      setFileUrl(res.file_url);
      setStoragePath(res.storage_path);
      setFileName(res.file_name);
      setFileSizeMb(String(res.file_size_mb));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveVersion = async () => {
    if (!id) return;
    if (!versionNumber.trim()) {
      showToast('Version number is required.', 'error');
      return;
    }
    if (!editingVersion && !fileUrl && !driveUrl.trim()) {
      showToast('Please upload an APK file or provide a Google Drive link.', 'error');
      return;
    }

    setSaving(true);
    try {
      const parsedSize = fileSizeMb.trim() ? parseFloat(fileSizeMb) : null;
      if (editingVersion) {
        await updateVersion(editingVersion.id, {
          version_number: versionNumber.trim(),
          file_url: fileUrl,
          storage_path: storagePath,
          file_name: fileName,
          drive_url: driveUrl.trim() || null,
          file_size_mb: parsedSize && !Number.isNaN(parsedSize) ? parsedSize : null,
          changelog: changelog.trim() || null,
          is_latest: isLatest,
        });
        showToast('Version updated!', 'success');
      } else {
        await createVersion(id, {
          version_number: versionNumber.trim(),
          file_url: fileUrl,
          storage_path: storagePath,
          file_name: fileName,
          drive_url: driveUrl.trim() || null,
          file_size_mb: parsedSize && !Number.isNaN(parsedSize) ? parsedSize : null,
          changelog: changelog.trim() || null,
          is_latest: isLatest,
        });
        showToast('New version added!', 'success');
      }
      setModalOpen(false);
      await loadVersions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save version.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVersion = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteVersion(deleteTarget.id);
      setDeleteTarget(null);
      showToast(`Deleted ${deleteTarget.version_number}`, 'success');
      await loadVersions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const latestVersion = versions.find((v) => v.is_latest) || versions[0];

  const downloadTypeLabel = (type: ApkVersion['download_type']) => {
    if (type === 'both') return 'File + Drive';
    if (type === 'drive') return 'Drive Link';
    return 'Direct File';
  };

  return (
    <AdminShell
      activeSection="manage"
      mobileTitle={`Version History${apk ? ` · ${apk.name}` : ''}`}
      mobileBackTo={id ? `/admin/apk/${id}/edit` : '/admin/dashboard'}
      mobileRightAction={
        latestVersion ? (
          <span className="px-2.5 py-1 rounded-full bg-success-bg text-accent-dark font-mono text-mono-sm shrink-0">
            {latestVersion.version_number} (Latest)
          </span>
        ) : undefined
      }
    >
      <div className="p-md md:p-xl pb-24 lg:pb-xl flex flex-col gap-md md:gap-lg">
        {loading ? (
          <div className="flex items-center justify-center py-2xl gap-sm text-text-secondary">
            <Spinner size={22} />
            <span className="font-body text-body-sm">Loading versions...</span>
          </div>
        ) : error || !apk ? (
          <div className="p-md rounded-xl bg-error-bg border border-error/30 text-error">
            {error || 'APK not found.'}
          </div>
        ) : (
          <>
            {/* Desktop Header */}
            <div className="hidden md:block">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-xs text-body-sm text-text-secondary mb-2"
              >
                <Link to="/admin/dashboard" className="hover:text-primary">
                  Dashboard
                </Link>
                <ChevronRight size={16} aria-hidden="true" />
                <Link to={`/admin/apk/${apk.id}/edit`} className="hover:text-primary">
                  {apk.name}
                </Link>
                <ChevronRight size={16} aria-hidden="true" />
                <span className="text-text-primary font-medium">Versions</span>
              </nav>

              <div className="flex items-center justify-between gap-md">
                <div className="flex items-center gap-md flex-wrap">
                  <h1 className="font-headline text-headline-lg text-text-primary">
                    Version History — {apk.name}
                  </h1>
                  {latestVersion && (
                    <span className="px-3 py-1 rounded-full bg-success-bg text-accent-dark font-mono text-mono-sm">
                      {latestVersion.version_number} (Latest)
                    </span>
                  )}
                </div>
                <Button variant="primary" onClick={openAddModal}>
                  <Plus size={18} aria-hidden="true" />
                  <span>Add New Version</span>
                </Button>
              </div>
            </div>

            {/* Desktop Versions Table */}
            <div className="hidden md:block bg-surface border border-border rounded-xl overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.07)]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-surface-dim border-b border-border">
                  <tr>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Version
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Release Date
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      File Size
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Download Type
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Downloads
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-text-secondary uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {versions.map((ver) => (
                    <tr key={ver.id} className="hover:bg-surface-dim">
                      <td className="px-4 py-3.5 font-mono text-mono-sm font-semibold text-text-primary">
                        {ver.version_number}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-secondary tabular-nums">
                        {formatDate(ver.release_date)}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-secondary tabular-nums">
                        {formatFileSize(ver.file_size_mb)}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-primary">
                        {downloadTypeLabel(ver.download_type)}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm text-text-primary tabular-nums">
                        {formatNumber(ver.download_count)}
                      </td>
                      <td className="px-4 py-3.5">
                        {ver.is_latest ? (
                          <Badge variant="success">Latest</Badge>
                        ) : (
                          <Badge variant="neutral">Published</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(ver)}
                          className="font-label text-label-sm text-primary hover:underline mr-3 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ver)}
                          className="font-label text-label-sm text-error hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Version Cards */}
            <div className="md:hidden flex flex-col gap-md">
              {versions.map((ver) => (
                <article
                  key={ver.id}
                  className="bg-surface border border-border rounded-xl p-md shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-sm">
                      <span className="font-mono text-title-md text-text-primary font-semibold">
                        {ver.version_number}
                      </span>
                      {ver.is_latest ? (
                        <Badge variant="success">Latest</Badge>
                      ) : (
                        <Badge variant="neutral">Published</Badge>
                      )}
                    </div>
                    <span className="font-body text-label-sm text-text-secondary tabular-nums">
                      {formatDate(ver.release_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-sm text-body-sm text-text-secondary tabular-nums">
                    <span>{formatFileSize(ver.file_size_mb)}</span>
                    <span>·</span>
                    <span>{downloadTypeLabel(ver.download_type)}</span>
                    <span>·</span>
                    <span>{formatNumber(ver.download_count)} downloads</span>
                  </div>
                  <div className="flex items-center gap-sm pt-sm border-t border-border-subtle">
                    <button
                      type="button"
                      onClick={() => openEditModal(ver)}
                      className="flex-1 py-2 rounded-lg border border-border text-text-primary font-label text-label-sm cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ver)}
                      className="flex-1 py-2 rounded-lg border border-error text-error font-label text-label-sm cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Mobile Floating Action Button */}
      <button
        type="button"
        onClick={openAddModal}
        className="md:hidden fixed bottom-6 right-5 z-30 inline-flex items-center gap-sm px-5 py-3.5 rounded-full bg-primary hover:bg-primary-dark text-on-primary font-label text-label-lg shadow-[0_4px_16px_rgba(0,0,0,0.12)] cursor-pointer"
      >
        <Plus size={20} aria-hidden="true" />
        <span>Add New Version</span>
      </button>

      {/* Add / Edit Version Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingVersion ? `Edit ${editingVersion.version_number}` : 'Add New Version'}
        maxWidthClass="max-w-[32rem]"
      >
        <div className="flex flex-col gap-md">
          <div className="grid grid-cols-2 gap-sm">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-text-primary">Version Number</span>
              <input
                type="text"
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
                placeholder="v18.10.0"
                className="w-full rounded-lg border border-border px-3.5 py-2.5 font-mono text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-text-primary">File Size (MB)</span>
              <input
                type="number"
                step="0.1"
                value={fileSizeMb}
                onChange={(e) => setFileSizeMb(e.target.value)}
                placeholder="48"
                className="w-full rounded-lg border border-border px-3.5 py-2.5 font-body text-body-sm"
              />
            </label>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-surface-container self-start">
            <button
              type="button"
              onClick={() => setSourceTab('file')}
              className={`px-3.5 py-1.5 rounded-md font-label text-label-sm cursor-pointer ${
                sourceTab === 'file' ? 'bg-surface text-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              Direct File
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('drive')}
              className={`px-3.5 py-1.5 rounded-md font-label text-label-sm cursor-pointer ${
                sourceTab === 'drive' ? 'bg-surface text-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              Google Drive Link
            </button>
          </div>

          {sourceTab === 'file' ? (
            <div className="flex flex-col gap-sm">
              <label className="border-2 border-dashed border-border hover:border-primary rounded-xl p-md text-center bg-surface-dim cursor-pointer flex flex-col items-center gap-xs">
                <CloudUpload size={26} className="text-primary" aria-hidden="true" />
                <p className="font-body text-body-sm text-text-secondary">
                  {fileName ? `Selected: ${fileName}` : 'Click to select .apk file'}
                </p>
                <input
                  type="file"
                  accept=".apk"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
              {uploading && fileName && (
                <ProgressBar progress={uploadPct} label={fileName} subLabel="Uploading..." />
              )}
            </div>
          ) : (
            <GoogleDrivePickerPanel
              driveUrl={driveUrl}
              onDriveUrlChange={setDriveUrl}
              onFileSizeDetected={(mb) => {
                if (!fileSizeMb) setFileSizeMb(String(mb));
              }}
            />
          )}

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-lg text-text-primary">Changelog</span>
            <textarea
              rows={3}
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder="Release notes..."
              className="w-full rounded-lg border border-border px-3.5 py-2 font-body text-body-sm"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="font-label text-label-lg text-text-primary">
              Set as Latest Version
            </span>
            <input
              type="checkbox"
              checked={isLatest}
              onChange={(e) => setIsLatest(e.target.checked)}
              className="w-5 h-5 rounded border-border text-primary"
            />
          </label>

          <div className="flex items-center justify-end gap-sm pt-sm">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
            >
              Cancel
            </button>
            <Button
              variant="primary"
              loading={saving}
              disabled={uploading}
              onClick={handleSaveVersion}
            >
              Save Version
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Version Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.version_number || 'Version'}?`}
      >
        <p className="font-body text-body-sm text-text-secondary">
          Are you sure you want to delete version{' '}
          <span className="font-mono font-semibold text-text-primary">
            {deleteTarget?.version_number}
          </span>
          ? Associated uploaded files will also be removed.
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
            onClick={handleDeleteVersion}
            className="px-4 py-2 rounded-lg bg-error text-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={dismissToast} />
    </AdminShell>
  );
}
