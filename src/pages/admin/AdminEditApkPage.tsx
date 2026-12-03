import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, CloudUpload, Package } from 'lucide-react';
import type { ApkWithLatest } from '../../types';
import {
  deleteApk,
  getApkById,
  updateApk,
  uploadApkFile,
  uploadIconFile,
} from '../../services/apiService';
import { AdminShell } from '../../components/layout/AdminShell';
import { ApkIcon } from '../../components/apk/ApkIcon';
import { GoogleDrivePickerPanel } from '../../components/apk/GoogleDrivePickerPanel';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Spinner } from '../../components/ui/Spinner';
import { Toast } from '../../components/ui/Toast';
import { useToast } from '../../hooks/useToast';
import { formatDate, formatFileSize } from '../../utils/formatters';

const CATEGORIES = ['Media', 'Social', 'Games', 'Productivity', 'Tools', 'Other'];

export function AdminEditApkPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast, showToast, dismissToast } = useToast();

  const [apk, setApk] = useState<ApkWithLatest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sourceTab, setSourceTab] = useState<'file' | 'drive'>('file');
  const [uploadingApk, setUploadingApk] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newFileUrl, setNewFileUrl] = useState<string | null>(null);
  const [newStoragePath, setNewStoragePath] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState<string | null>(null);
  const abortUploadRef = useRef<(() => void) | null>(null);

  const [driveUrl, setDriveUrl] = useState('');
  const [name, setName] = useState('');
  const [developer, setDeveloper] = useState('');
  const [category, setCategory] = useState('Media');
  const [versionNumber, setVersionNumber] = useState('');
  const [fileSizeMb, setFileSizeMb] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [iconStoragePath, setIconStoragePath] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getApkById(id)
      .then((res) => {
        setApk(res.apk);
        setName(res.apk.name);
        setDeveloper(res.apk.developer);
        setCategory(res.apk.category);
        setVersionNumber(res.apk.latest_version?.version_number || '');
        setFileSizeMb(
          res.apk.latest_version?.file_size_mb !== null &&
            res.apk.latest_version?.file_size_mb !== undefined
            ? String(res.apk.latest_version.file_size_mb)
            : '',
        );
        setShortDescription(res.apk.short_description);
        setIsPublished(res.apk.is_published);
        setDriveUrl(res.apk.latest_version?.drive_url || '');
        setIconUrl(res.apk.icon_url);
        setIconStoragePath(res.apk.icon_storage_path || null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load APK.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleReplaceFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.apk')) {
      showToast('Only .apk files are accepted.', 'error');
      return;
    }
    setUploadingApk(true);
    setUploadProgress(0);
    setNewFileName(file.name);
    const { promise, abort } = uploadApkFile(file, setUploadProgress, apk?.latest_version?.storage_path);
    abortUploadRef.current = abort;
    try {
      const res = await promise;
      setNewFileUrl(res.file_url);
      setNewStoragePath(res.storage_path);
      setNewFileName(res.file_name);
      setFileSizeMb(String(res.file_size_mb));
      showToast('Replacement APK uploaded! Click Update APK to save.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingApk(false);
      abortUploadRef.current = null;
    }
  };

  const handleIconChange = async (file: File) => {
    try {
      const res = await uploadIconFile(file);
      setIconUrl(res.icon_url);
      setIconStoragePath(res.icon_storage_path);
      showToast('Icon uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Icon upload failed.', 'error');
    }
  };

  const handleSave = async () => {
    if (!id) return;
    if (!name.trim()) {
      showToast('App Name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const parsedSize = fileSizeMb.trim() ? parseFloat(fileSizeMb) : null;
      const updated = await updateApk(id, {
        name: name.trim(),
        developer: developer.trim(),
        category,
        short_description: shortDescription.trim(),
        description: shortDescription.trim(),
        is_published: isPublished,
        version_number: versionNumber.trim() || undefined,
        file_size_mb: parsedSize && !Number.isNaN(parsedSize) ? parsedSize : null,
        file_url: newFileUrl !== null ? newFileUrl : undefined,
        storage_path: newStoragePath !== null ? newStoragePath : undefined,
        file_name: newFileName !== null ? newFileName : undefined,
        drive_url: driveUrl.trim() || null,
        icon_url: iconUrl,
        icon_storage_path: iconStoragePath,
      });
      setApk(updated);
      setNewFileUrl(null);
      setNewStoragePath(null);
      setNewFileName(null);
      showToast('APK updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!id || deleteConfirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      await deleteApk(id);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      activeSection="manage"
      mobileTitle={`Edit APK${apk ? ` — ${apk.name}` : ''}`}
      mobileBackTo="/admin/dashboard"
      mobileRightAction={
        id ? (
          <Link
            to={`/admin/apk/${id}/versions`}
            className="px-2.5 py-1.5 rounded-lg bg-primary-soft text-primary font-label text-label-sm shrink-0"
          >
            Versions
          </Link>
        ) : undefined
      }
    >
      <div className="p-md md:p-xl pb-24 lg:pb-xl">
        {loading ? (
          <div className="flex items-center justify-center py-2xl gap-sm text-text-secondary">
            <Spinner size={22} />
            <span className="font-body text-body-sm">Loading APK...</span>
          </div>
        ) : error || !apk ? (
          <div className="p-md rounded-xl bg-error-bg border border-error/30 text-error">
            {error || 'APK not found.'}
          </div>
        ) : (
          <div className="max-w-4xl flex flex-col gap-lg">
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
                <span>Manage APKs</span>
                <ChevronRight size={16} aria-hidden="true" />
                <span className="text-text-primary font-medium">Edit</span>
              </nav>
              <div className="flex items-center justify-between gap-md">
                <h1 className="font-headline text-headline-lg text-text-primary">
                  Edit APK — {apk.name}
                </h1>
                <div className="flex items-center gap-sm">
                  <Link
                    to={`/admin/apk/${apk.id}/versions`}
                    className="px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-dim text-text-primary font-label text-label-lg"
                  >
                    Manage Versions
                  </Link>
                  <Button
                    variant="primary"
                    loading={saving}
                    disabled={uploadingApk}
                    onClick={handleSave}
                  >
                    Update APK
                  </Button>
                </div>
              </div>
            </div>

            {/* Current File & Replace */}
            <section className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-md">
              <div className="p-3 md:p-md rounded-lg bg-primary-soft border border-primary/20 flex items-start md:items-center gap-sm">
                <Package size={18} className="text-primary shrink-0 mt-0.5 md:mt-0" />
                <span className="font-body text-label-sm md:text-body-sm text-text-primary">
                  Current file:{' '}
                  <span className="font-mono font-medium">
                    {newFileName ||
                      apk.latest_version?.file_name ||
                      `${apk.name.toLowerCase().replace(/\s+/g, '_')}.apk`}
                  </span>{' '}
                  — {formatFileSize(apk.latest_version?.file_size_mb)} — uploaded{' '}
                  {formatDate(apk.latest_version?.release_date || apk.updated_at)}
                </span>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-sm">
                <span className="font-label text-label-lg text-text-primary">
                  Replace APK File
                </span>
                <div className="grid grid-cols-2 md:inline-flex p-1 rounded-lg bg-surface-container">
                  <button
                    type="button"
                    onClick={() => setSourceTab('file')}
                    className={`px-3.5 py-1.5 rounded-md font-label text-label-sm cursor-pointer ${
                      sourceTab === 'file'
                        ? 'bg-surface text-primary shadow-sm'
                        : 'text-text-secondary'
                    }`}
                  >
                    Upload File
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('drive')}
                    className={`px-3.5 py-1.5 rounded-md font-label text-label-sm cursor-pointer ${
                      sourceTab === 'drive'
                        ? 'bg-surface text-primary shadow-sm'
                        : 'text-text-secondary'
                    }`}
                  >
                    Google Drive Link
                  </button>
                </div>
              </div>

              {sourceTab === 'file' ? (
                <>
                  <label className="border-2 border-dashed border-border hover:border-primary rounded-xl p-md md:p-lg text-center bg-surface-dim cursor-pointer flex flex-col items-center gap-xs">
                    <CloudUpload size={28} className="text-primary" aria-hidden="true" />
                    <p className="font-title text-body-sm font-semibold text-text-primary">
                      Drag replacement .apk here or click to browse
                    </p>
                    <input
                      type="file"
                      accept=".apk"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleReplaceFile(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {uploadingApk && newFileName && (
                    <ProgressBar
                      progress={uploadProgress}
                      label={newFileName}
                      subLabel="Uploading replacement..."
                      onCancel={() => abortUploadRef.current?.()}
                    />
                  )}
                </>
              ) : (
                <GoogleDrivePickerPanel
                existingStoragePath={apk?.latest_version?.storage_path}
                  driveUrl={driveUrl}
                  onDriveUrlChange={setDriveUrl}
                  onFileSizeDetected={(mb) => setFileSizeMb(String(mb))}
                  onFileImported={(result) => {
                    setNewFileUrl(result.file_url);
                    setNewStoragePath(result.storage_path);
                    setNewFileName(result.file_name);
                    setFileSizeMb(String(result.file_size_mb));
                    setDriveUrl('');
                    showToast('APK imported from Google Drive into website storage.', 'success');
                    setSourceTab('file');
                  }}
                />
              )}
            </section>

            {/* Pre-filled Metadata */}
            <section className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] grid grid-cols-1 md:grid-cols-2 gap-md">
              <div className="md:col-span-2 flex items-center justify-between pb-md border-b border-border-subtle">
                <div className="flex items-center gap-sm md:gap-md">
                  <ApkIcon apk={{ ...apk, icon_url: iconUrl }} size="lg" />
                  <div>
                    <span className="block font-title text-body-sm md:text-title-md font-semibold text-text-primary">
                      {name || apk.name}
                    </span>
                    <span className="font-body text-label-sm md:text-body-sm text-text-secondary">
                      App icon preview (512×512px)
                    </span>
                  </div>
                </div>
                <label className="px-3 md:px-4 py-1.5 md:py-2 rounded-lg border border-border bg-surface hover:bg-surface-dim font-label text-label-sm text-text-primary cursor-pointer">
                  Change Icon
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleIconChange(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">App Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">App Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">Version Number</span>
                <input
                  type="text"
                  value={versionNumber}
                  onChange={(e) => setVersionNumber(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-mono text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">File Size (MB)</span>
                <input
                  type="number"
                  step="0.1"
                  value={fileSizeMb}
                  onChange={(e) => setFileSizeMb(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <label className="md:col-span-2 flex flex-col gap-1.5">
                <span className="font-label text-label-lg text-text-primary">
                  Short Description
                </span>
                <textarea
                  rows={2}
                  maxLength={200}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </label>

              <div className="md:col-span-2 flex items-center justify-between pt-md border-t border-border-subtle">
                <span className="font-label text-label-lg text-text-primary">
                  Status: {isPublished ? 'Published' : 'Draft'}
                </span>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  aria-label="Published status"
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
              </div>
            </section>

            {/* Danger Zone */}
            <section className="bg-surface border border-error rounded-xl p-md md:p-lg flex flex-col md:flex-row md:items-center justify-between gap-sm">
              <div>
                <h2 className="font-title text-title-md text-error">Danger Zone</h2>
                <p className="font-body text-body-sm text-text-secondary">
                  Permanently delete this APK and all its versions from Uakasha APK Hub.
                </p>
              </div>
              <Button
                variant="danger-outline"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeleteModalOpen(true);
                }}
                className="shrink-0"
              >
                Delete this APK
              </Button>
            </section>
          </div>
        )}
      </div>

      {/* Mobile Sticky Bottom Update Button */}
      {apk && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-border p-md">
          <Button
            variant="primary"
            loading={saving}
            disabled={uploadingApk}
            onClick={handleSave}
            className="w-full py-3"
          >
            Update APK
          </Button>
        </div>
      )}

      {/* Danger Zone Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={`Delete ${apk?.name || 'APK'}?`}
      >
        <p className="font-body text-body-sm text-text-secondary">
          Are you sure? This will permanently delete the APK and all its versions. Type{' '}
          <span className="font-mono font-semibold text-error">DELETE</span> to confirm.
        </p>
        <input
          type="text"
          value={deleteConfirmText}
          onChange={(e) => setDeleteConfirmText(e.target.value)}
          placeholder="Type DELETE"
          aria-label="Type DELETE to confirm"
          className="w-full rounded-lg border border-border px-4 py-2.5 font-mono text-body-sm"
        />
        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={() => setDeleteModalOpen(false)}
            className="px-4 py-2.5 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteConfirmText !== 'DELETE' || deleting}
            onClick={handlePermanentDelete}
            className="px-5 py-2.5 rounded-lg bg-error text-on-primary font-label text-label-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {deleting ? 'Deleting...' : 'Permanently Delete'}
          </button>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={dismissToast} />
    </AdminShell>
  );
}
