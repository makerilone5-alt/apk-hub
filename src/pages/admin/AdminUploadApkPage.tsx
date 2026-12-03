import { useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit, CheckCircle2, CloudUpload, Image as ImageIcon } from 'lucide-react';
import {
  createApk,
  uploadApkFile,
  uploadIconFile,
} from '../../services/apiService';
import { AdminShell } from '../../components/layout/AdminShell';
import { GoogleDrivePickerPanel } from '../../components/apk/GoogleDrivePickerPanel';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Button } from '../../components/ui/Button';
import { Toast } from '../../components/ui/Toast';
import { useToast } from '../../hooks/useToast';
import { AiThinkingAdvisorModal } from '../../components/apk/AiThinkingAdvisorModal';

const CATEGORIES = ['Media', 'Social', 'Games', 'Productivity', 'Tools', 'Other'];

export function AdminUploadApkPage() {
  const navigate = useNavigate();
  const { toast, showToast, dismissToast } = useToast();

  const [sourceTab, setSourceTab] = useState<'file' | 'drive'>('file');
  const [dragging, setDragging] = useState(false);

  // Uploaded APK file state
  const [uploadingApk, setUploadingApk] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [uploadedStoragePath, setUploadedStoragePath] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const abortUploadRef = useRef<(() => void) | null>(null);

  // Google Drive link
  const [driveUrl, setDriveUrl] = useState('');

  // Metadata fields
  const [appName, setAppName] = useState('');
  const [developer, setDeveloper] = useState('');
  const [category, setCategory] = useState('Media');
  const [versionNumber, setVersionNumber] = useState('');
  const [fileSizeMb, setFileSizeMb] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [changelog, setChangelog] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  // Icon upload
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [iconStoragePath, setIconStoragePath] = useState<string | null>(null);
  const [uploadingIcon, setUploadingIcon] = useState(false);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const handleApkFileSelected = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setUploadError('Only .apk files are accepted.');
      return;
    }
    if (file.size > 500 * 1024 * 1024 * 1024) {
      setUploadError('File exceeds the 500 GB upload limit.');
      return;
    }

    setUploadError(null);
    setUploadingApk(true);
    setUploadProgress(0);
    setUploadedFileName(file.name);

    const { promise, abort } = uploadApkFile(file, setUploadProgress);
    abortUploadRef.current = abort;

    try {
      const result = await promise;
      setUploadedFileUrl(result.file_url);
      setUploadedStoragePath(result.storage_path);
      setUploadedFileName(result.file_name);
      if (!fileSizeMb) {
        setFileSizeMb(String(result.file_size_mb));
      }
      setUploadProgress(100);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
      setUploadedFileName(null);
      setUploadedFileUrl(null);
      setUploadedStoragePath(null);
    } finally {
      setUploadingApk(false);
      abortUploadRef.current = null;
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleApkFileSelected(file);
  };

  const handleIconChange = async (file: File) => {
    setUploadingIcon(true);
    try {
      const res = await uploadIconFile(file);
      setIconUrl(res.icon_url);
      setIconStoragePath(res.icon_storage_path);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Icon upload failed.', 'error');
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleSubmit = async (publishOverride?: boolean) => {
    setFormError(null);
    const finalPublished = publishOverride !== undefined ? publishOverride : isPublished;

    if (!appName.trim()) {
      setFormError('App Name is required.');
      return;
    }
    if (!versionNumber.trim()) {
      setFormError('Version Number is required.');
      return;
    }
    if (!uploadedFileUrl && !driveUrl.trim()) {
      setFormError('Please upload an .apk file or provide a Google Drive link.');
      return;
    }

    setSaving(true);
    try {
      const parsedSize = fileSizeMb.trim() ? parseFloat(fileSizeMb) : null;
      await createApk({
        name: appName.trim(),
        developer: developer.trim() || 'Independent Developer',
        category,
        version_number: versionNumber.trim(),
        file_size_mb: parsedSize && !Number.isNaN(parsedSize) ? parsedSize : null,
        short_description: shortDescription.trim(),
        description: shortDescription.trim(),
        changelog: changelog.trim() || null,
        file_url: uploadedFileUrl,
        storage_path: uploadedStoragePath,
        file_name: uploadedFileName,
        drive_url: driveUrl.trim() || null,
        icon_url: iconUrl,
        icon_storage_path: iconStoragePath,
        is_published: finalPublished,
      });

      showToast(finalPublished ? 'APK published!' : 'Saved as draft!', 'success');
      window.setTimeout(() => navigate('/admin/dashboard'), 500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save APK.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeSection="upload"
      mobileTitle="Upload New APK"
      mobileBackTo="/admin/dashboard"
      mobileRightAction={<span />}
    >
      <div className="p-md md:p-xl pb-24 lg:pb-xl">
        <div className="max-w-4xl flex flex-col gap-lg">
          <div className="hidden md:flex items-center justify-between gap-md">
            <h1 className="font-headline text-headline-lg text-text-primary">Upload New APK</h1>
            <div className="flex items-center gap-sm">
              <Button
                variant="secondary"
                disabled={saving || uploadingApk}
                onClick={() => handleSubmit(false)}
              >
                Save as Draft
              </Button>
              <Button
                variant="primary"
                loading={saving}
                disabled={uploadingApk}
                onClick={() => handleSubmit(true)}
              >
                Save &amp; Publish
              </Button>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-md rounded-xl bg-error-bg border border-error/30 text-error font-body text-body-sm"
            >
              {formError}
            </div>
          )}

          {/* Upload Source Card */}
          <section className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-md">
            <div className="grid grid-cols-2 md:inline-flex p-1 rounded-lg bg-surface-container md:self-start">
              <button
                type="button"
                onClick={() => setSourceTab('file')}
                className={`px-4 py-2 rounded-md font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                  sourceTab === 'file'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('drive')}
                className={`px-4 py-2 rounded-md font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                  sourceTab === 'drive'
                    ? 'bg-surface text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                Google Drive Link
              </button>
            </div>

            {sourceTab === 'file' ? (
              <div className="flex flex-col gap-md">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-lg md:p-xl text-center flex flex-col items-center gap-sm transition-colors duration-state-change ${
                    dragging
                      ? 'border-primary bg-primary-soft'
                      : 'border-border bg-surface-dim'
                  }`}
                >
                  <CloudUpload size={36} className="text-primary" aria-hidden="true" />
                  <p className="font-title text-body-sm md:text-title-md font-semibold text-text-primary">
                    Select an APK from your phone or computer
                  </p>
                  <p className="font-body text-label-sm md:text-body-sm text-text-secondary">
                    APK files only · Maximum 500 GB
                  </p>
                  <label className="relative inline-flex min-h-12 w-full max-w-sm items-center justify-center rounded-lg bg-primary px-5 py-3 font-label text-sm font-semibold text-on-primary cursor-pointer shadow-sm">
                    <span>{uploadingApk ? 'Uploading APK...' : 'Choose APK File'}</span>
                    <input
                      type="file"
                      accept=".apk,application/vnd.android.package-archive,application/octet-stream"
                      disabled={uploadingApk}
                      aria-label="Choose APK file from device"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      onChange={(e) => {
                        const selectedFile = e.currentTarget.files?.[0];
                        if (selectedFile) void handleApkFileSelected(selectedFile);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                  <p className="font-body text-label-sm text-text-secondary">
                    You can also drag and drop the APK here on a computer.
                  </p>
                </div>

                {uploadError && (
                  <p className="font-body text-body-sm text-error">{uploadError}</p>
                )}

                {uploadingApk && uploadedFileName && (
                  <ProgressBar
                    progress={uploadProgress}
                    label={uploadedFileName}
                    subLabel="Uploading APK..."
                  />
                )}

                {!uploadingApk && uploadedFileUrl && uploadedFileName && (
                  <div className="p-md rounded-lg bg-surface-dim border border-border flex items-center justify-between gap-md">
                    <div className="flex items-center gap-sm min-w-0 flex-1">
                      <CheckCircle2 size={20} className="text-accent-dark shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-body-sm mb-1">
                          <span className="font-mono text-text-primary truncate">
                            {uploadedFileName}
                          </span>
                          <span className="text-text-secondary tabular-nums shrink-0 ml-2">
                            {fileSizeMb ? `${fileSizeMb} MB` : ''} · 100%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div className="h-full w-full bg-accent-dark rounded-full" />
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFileUrl(null);
                        setUploadedFileName(null);
                        setUploadedStoragePath(null);
                      }}
                      className="text-text-secondary hover:text-error font-label text-label-sm cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <GoogleDrivePickerPanel
                driveUrl={driveUrl}
                onDriveUrlChange={setDriveUrl}
                onFileSizeDetected={(mb) => {
                  if (!fileSizeMb) setFileSizeMb(String(mb));
                }}
                onFileImported={(result) => {
                  setUploadedFileUrl(result.file_url);
                  setUploadedStoragePath(result.storage_path);
                  setUploadedFileName(result.file_name);
                  setFileSizeMb(String(result.file_size_mb));
                  setUploadError(null);
                  setSourceTab('file');
                  showToast('APK imported from Google Drive into website storage.', 'success');
                }}
              />
            )}
          </section>

          {/* Metadata Card */}
          <section className="bg-surface border border-border rounded-xl p-md md:p-lg shadow-[0_2px_12px_rgba(0,0,0,0.07)] grid grid-cols-1 md:grid-cols-2 gap-md">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-text-primary">
                App Name <span className="text-error">*</span>
              </span>
              <input
                type="text"
                required
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="e.g. YouTube Vanced"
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
              <span className="font-label text-label-lg text-text-primary">
                Version Number <span className="text-error">*</span>
              </span>
              <input
                type="text"
                required
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
                placeholder="v2.1.4"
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
                placeholder="48"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <label className="md:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-text-primary">Developer</span>
              <input
                type="text"
                value={developer}
                onChange={(e) => setDeveloper(e.target.value)}
                placeholder="e.g. Team Vanced"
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
                placeholder="Concise summary for listing cards (max 200 chars)"
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </label>

            <div className="md:col-span-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-text-primary">
                  What&apos;s New / Changelog
                </span>
                <button
                  type="button"
                  onClick={() => setAiModalOpen(true)}
                  className="inline-flex items-center gap-xs text-label-sm font-label text-primary hover:underline cursor-pointer"
                >
                  <BrainCircuit size={14} aria-hidden="true" />
                  <span>AI Release Review</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="Release notes for this version..."
                className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 font-body text-body-sm text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-between pt-md border-t border-border-subtle">
              <div className="flex items-center gap-md">
                {iconUrl ? (
                  <img
                    src={iconUrl}
                    alt="App icon preview"
                    className="w-12 h-12 rounded-xl object-cover border border-border"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-surface-container border border-border flex items-center justify-center text-text-muted">
                    <ImageIcon size={22} aria-hidden="true" />
                  </div>
                )}
                <div>
                  <span className="block font-label text-label-lg text-text-primary">App Icon</span>
                  <span className="font-body text-label-sm text-text-secondary">
                    Square PNG/JPG, max 512×512px
                  </span>
                </div>
              </div>
              <label className="px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-dim font-label text-label-sm text-text-primary cursor-pointer">
                {uploadingIcon ? 'Uploading...' : 'Upload Icon'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const img = e.target.files?.[0];
                    if (img) handleIconChange(img);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <div className="md:col-span-2 flex items-center justify-between pt-md border-t border-border-subtle">
              <div>
                <span className="block font-label text-label-lg text-text-primary">Status</span>
                <span className="font-body text-label-sm text-text-secondary">
                  Toggle between Published and Draft
                </span>
              </div>
              <label className="inline-flex items-center gap-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                />
                <span className="font-label text-label-lg text-text-primary">
                  {isPublished ? 'Published' : 'Draft'}
                </span>
              </label>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Sticky Bottom Save Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-border p-md flex items-center gap-sm">
        <Button
          variant="secondary"
          disabled={saving || uploadingApk}
          onClick={() => handleSubmit(false)}
          className="flex-1"
        >
          Save as Draft
        </Button>
        <Button
          variant="primary"
          loading={saving}
          disabled={uploadingApk}
          onClick={() => handleSubmit(true)}
          className="flex-1"
        >
          Save &amp; Publish
        </Button>
      </div>

      <AiThinkingAdvisorModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Release & Compatibility Review"
        mode="admin-triage"
        context={`App Name: ${appName || 'Draft App'}\nCategory: ${category}\nVersion: ${
          versionNumber || 'N/A'
        }\nDescription: ${shortDescription}\nChangelog: ${changelog}`}
        suggestedQueries={[
          'Review this APK metadata and draft clear, user-friendly release notes and safety reminders.',
          'Check for potential Android compatibility risks or missing metadata before publishing.',
        ]}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </AdminShell>
  );
}
