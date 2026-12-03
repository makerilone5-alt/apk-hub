import { useState } from 'react';
import { FolderOpen, Globe, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  deleteDriveFile,
  listDriveApkFiles,
  shareDriveFilePublicly,
  uploadApkToDrive,
  downloadDriveApkFile,
  type DriveFileItem,
} from '../../services/googleDriveService';
import { isValidGoogleDriveUrl } from '../../utils/apkRules';
import { uploadApkFile } from '../../services/apiService';
import { Modal } from '../ui/Modal';
import { ProgressBar } from '../ui/ProgressBar';
import { Spinner } from '../ui/Spinner';

interface GoogleDrivePickerPanelProps {
  driveUrl: string;
  onDriveUrlChange: (url: string) => void;
  onFileSizeDetected?: (mb: number) => void;
  onFileImported?: (result: { file_url: string; storage_path: string; file_name: string; file_size_mb: number }) => void;
  existingStoragePath?: string | null;
}

export function GoogleDrivePickerPanel({
  driveUrl,
  onDriveUrlChange,
  onFileSizeDetected,
  onFileImported,
  existingStoragePath,
}: GoogleDrivePickerPanelProps) {
  const { driveToken, driveUser, connectGoogleDrive } = useAuth();
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importingFileId, setImportingFileId] = useState<string | null>(null);
  const [importProgress, setImportProgress] = useState(0);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadName, setUploadName] = useState('');
  const [confirmShareTarget, setConfirmShareTarget] = useState<DriveFileItem | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<DriveFileItem | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const handleConnect = async () => {
    setDriveError(null);
    try {
      const token = await connectGoogleDrive();
      if (token) {
        await fetchFiles(token);
      }
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Failed to connect Google Drive.');
    }
  };

  const fetchFiles = async (tokenOverride?: string) => {
    const token = tokenOverride || driveToken;
    if (!token) return;
    setLoadingFiles(true);
    setDriveError(null);
    try {
      const items = await listDriveApkFiles(token);
      setFiles(items);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Could not list Google Drive files.');
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleImportToWebsite = async (item: DriveFileItem) => {
    if (!driveToken || !onFileImported) return;
    setImportingFileId(item.id);
    setImportProgress(0);
    setDriveError(null);
    try {
      const file = await downloadDriveApkFile(driveToken, item.id, item.name);
      const { promise } = uploadApkFile(file, setImportProgress, existingStoragePath);
      const result = await promise;
      onFileImported(result);
      onDriveUrlChange('');
      if (onFileSizeDetected) onFileSizeDetected(result.file_size_mb);
      setImportProgress(100);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Could not import this APK to the website.');
    } finally {
      setImportingFileId(null);
    }
  };

  const handleUploadToDrive = async (file: File) => {
    if (!driveToken) return;
    setUploading(true);
    setUploadPct(0);
    setUploadName(file.name);
    setDriveError(null);
    try {
      const uploaded = await uploadApkToDrive(driveToken, file, setUploadPct);
      setFiles((prev) => [uploaded, ...prev]);
      if (uploaded.webViewLink) {
        onDriveUrlChange(uploaded.webViewLink);
      }
      if (uploaded.size && onFileSizeDetected) {
        const mb = Number((Number(uploaded.size) / (1024 * 1024)).toFixed(1));
        if (mb > 0) onFileSizeDetected(mb);
      }
      setConfirmShareTarget(uploaded);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Drive upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const executeSharePublic = async () => {
    if (!driveToken || !confirmShareTarget) return;
    setActionBusy(true);
    setDriveError(null);
    try {
      await shareDriveFilePublicly(driveToken, confirmShareTarget.id);
      if (confirmShareTarget.webViewLink) {
        onDriveUrlChange(confirmShareTarget.webViewLink);
      }
      if (confirmShareTarget.size && onFileSizeDetected) {
        const mb = Number((Number(confirmShareTarget.size) / (1024 * 1024)).toFixed(1));
        if (mb > 0) onFileSizeDetected(mb);
      }
      setConfirmShareTarget(null);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Permission update failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const executeDeleteDriveFile = async () => {
    if (!driveToken || !confirmDeleteTarget) return;
    setActionBusy(true);
    setDriveError(null);
    try {
      await deleteDriveFile(driveToken, confirmDeleteTarget.id);
      setFiles((prev) => prev.filter((f) => f.id !== confirmDeleteTarget.id));
      if (confirmDeleteTarget.webViewLink && driveUrl === confirmDeleteTarget.webViewLink) {
        onDriveUrlChange('');
      }
      setConfirmDeleteTarget(null);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-md">
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-lg text-text-primary">
          Paste Google Drive link here
        </span>
        <input
          type="url"
          value={driveUrl}
          onChange={(e) => onDriveUrlChange(e.target.value)}
          placeholder="https://drive.google.com/file/d/..."
          className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <span className="font-body text-label-sm text-text-secondary">
          Make sure the file is set to &lsquo;Anyone with the link can view&rsquo;
        </span>
        {driveUrl && !isValidGoogleDriveUrl(driveUrl) && (
          <span className="font-body text-label-sm text-warning">
            Tip: Use a valid drive.google.com shareable URL.
          </span>
        )}
      </label>

      <div className="rounded-xl border border-border bg-surface-dim p-md flex flex-col gap-sm">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div>
            <span className="block font-label text-label-lg text-text-primary">
              Google Drive Browser & Uploader
            </span>
            <span className="font-body text-label-sm text-text-secondary">
              {driveUser
                ? `Connected as ${driveUser.email}`
                : 'Connect your Google Drive to browse or upload .apk files directly'}
            </span>
          </div>

          {!driveToken ? (
            <div className="w-full sm:w-auto">
              <button
                type="button"
                onClick={handleConnect}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span>Sign in with Google</span>
                </div>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-xs">
              <button
                type="button"
                onClick={() => fetchFiles()}
                className="inline-flex items-center gap-xs px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-container font-label text-label-sm text-text-primary cursor-pointer"
              >
                <RefreshCw size={14} className={loadingFiles ? 'animate-spin' : ''} />
                <span>Refresh</span>
              </button>
              <label className="inline-flex items-center gap-xs px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-dark text-on-primary font-label text-label-sm cursor-pointer">
                <UploadCloud size={14} />
                <span>Upload to Drive</span>
                <input
                  type="file"
                  accept=".apk"
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) handleUploadToDrive(selected);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          )}
        </div>

        {driveError && (
          <p className="font-body text-label-sm text-error bg-error-bg px-3 py-2 rounded-lg border border-error/20">
            {driveError}
          </p>
        )}

        {uploading && <ProgressBar progress={uploadPct} label={uploadName} subLabel="Uploading to Google Drive..." />}
        {importingFileId && <ProgressBar progress={importProgress} label={files.find((file) => file.id === importingFileId)?.name || 'APK'} subLabel="Importing from Drive to website storage..." />}

        {driveToken && loadingFiles && (
          <div className="flex items-center gap-sm py-sm text-text-secondary font-body text-body-sm">
            <Spinner size={16} />
            <span>Loading APK files from Google Drive...</span>
          </div>
        )}

        {driveToken && !loadingFiles && files.length > 0 && (
          <div className="divide-y divide-border-subtle rounded-lg border border-border bg-surface overflow-hidden">
            {files.map((item) => {
              const sizeMb = item.size
                ? `${(Number(item.size) / (1024 * 1024)).toFixed(1)} MB`
                : 'Unknown size';
              return (
                <div
                  key={item.id}
                  className="px-3 py-2.5 flex items-center justify-between gap-sm text-body-sm"
                >
                  <div className="flex items-center gap-sm min-w-0">
                    <FolderOpen size={16} className="text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-mono text-mono-sm text-text-primary truncate">{item.name}</p>
                      <p className="font-body text-label-sm text-text-secondary tabular-nums">{sizeMb}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-xs shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(importingFileId)}
                      onClick={() => handleImportToWebsite(item)}
                      className="px-2.5 py-1 rounded-md bg-primary-soft text-primary font-label text-label-sm cursor-pointer disabled:opacity-50"
                    >
                      {importingFileId === item.id ? 'Importing...' : 'Import to Website'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(importingFileId)}
                      onClick={() => {
                        if (item.webViewLink) onDriveUrlChange(item.webViewLink);
                        if (item.size && onFileSizeDetected) {
                          const mb = Number((Number(item.size) / (1024 * 1024)).toFixed(1));
                          if (mb > 0) onFileSizeDetected(mb);
                        }
                      }}
                      className="px-2.5 py-1 rounded-md border border-border text-text-secondary font-label text-label-sm cursor-pointer disabled:opacity-50"
                    >
                      Use Drive Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmShareTarget(item)}
                      title="Make publicly viewable on Google Drive"
                      aria-label={`Share ${item.name} publicly`}
                      className="p-1.5 rounded-md text-text-secondary hover:text-primary hover:bg-primary-soft cursor-pointer"
                    >
                      <Globe size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTarget(item)}
                      title="Delete file from Google Drive"
                      aria-label={`Delete ${item.name} from Google Drive`}
                      className="p-1.5 rounded-md text-text-secondary hover:text-error hover:bg-error-bg cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal for Sharing Publicly on Drive */}
      <Modal
        open={Boolean(confirmShareTarget)}
        onClose={() => setConfirmShareTarget(null)}
        title="Share Google Drive File Publicly?"
      >
        <p className="font-body text-body-sm text-text-secondary">
          Grant &ldquo;Anyone with the link can view&rdquo; permission on{' '}
          <span className="font-mono font-semibold text-text-primary">
            {confirmShareTarget?.name}
          </span>{' '}
          in your Google Drive so public users can download it?
        </p>
        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={() => setConfirmShareTarget(null)}
            className="px-4 py-2 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={executeSharePublic}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {actionBusy ? 'Updating...' : 'Confirm & Share'}
          </button>
        </div>
      </Modal>

      {/* Explicit Confirmation Modal for Deleting Drive File */}
      <Modal
        open={Boolean(confirmDeleteTarget)}
        onClose={() => setConfirmDeleteTarget(null)}
        title="Delete File from Google Drive?"
      >
        <p className="font-body text-body-sm text-text-secondary">
          Are you sure you want to permanently delete{' '}
          <span className="font-mono font-semibold text-error">
            {confirmDeleteTarget?.name}
          </span>{' '}
          from your Google Drive? This action cannot be undone.
        </p>
        <div className="flex items-center justify-end gap-sm pt-sm">
          <button
            type="button"
            onClick={() => setConfirmDeleteTarget(null)}
            className="px-4 py-2 rounded-lg border border-border font-label text-label-lg text-text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={actionBusy}
            onClick={executeDeleteDriveFile}
            className="px-4 py-2 rounded-lg bg-error text-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {actionBusy ? 'Deleting...' : 'Delete from Drive'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
