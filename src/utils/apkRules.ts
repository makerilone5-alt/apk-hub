import type { ApkWithLatest, ApkVersion, DownloadType, SubmitRequestInput } from '../types';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function isNewApk(createdAt: string, nowMs: number = Date.now()): boolean {
  const createdMs = new Date(createdAt).getTime();
  if (Number.isNaN(createdMs)) return false;
  const diff = nowMs - createdMs;
  return diff >= 0 && diff <= SEVEN_DAYS_MS;
}

export function filterApksByQuery(apks: ApkWithLatest[], query: string): ApkWithLatest[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return apks;
  return apks.filter((apk) => {
    const version = apk.latest_version?.version_number?.toLowerCase() ?? '';
    return (
      apk.name.toLowerCase().includes(trimmed) ||
      apk.category.toLowerCase().includes(trimmed) ||
      apk.short_description.toLowerCase().includes(trimmed) ||
      version.includes(trimmed)
    );
  });
}

export function sortVersionsDesc(versions: ApkVersion[]): ApkVersion[] {
  return [...versions].sort((a, b) => {
    if (a.is_latest && !b.is_latest) return -1;
    if (!a.is_latest && b.is_latest) return 1;
    const dateDiff = new Date(b.release_date).getTime() - new Date(a.release_date).getTime();
    if (dateDiff !== 0) return dateDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function resolveDownloadType(fileUrl?: string | null, driveUrl?: string | null): DownloadType {
  const hasFile = Boolean(fileUrl && fileUrl.trim().length > 0);
  const hasDrive = Boolean(driveUrl && driveUrl.trim().length > 0);
  if (hasFile && hasDrive) return 'both';
  if (hasDrive) return 'drive';
  return 'supabase';
}

export function validateApkRequestInput(input: SubmitRequestInput): { valid: boolean; error?: string } {
  const name = input.app_name?.trim() ?? '';
  if (!name) {
    return { valid: false, error: 'App Name is required.' };
  }
  if (input.notes && input.notes.length > 300) {
    return { valid: false, error: 'Notes must be 300 characters or fewer.' };
  }
  if (input.store_link && input.store_link.trim().length > 0) {
    try {
      const parsed = new URL(input.store_link.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { valid: false, error: 'Please enter a valid http or https URL.' };
      }
    } catch {
      return { valid: false, error: 'Please enter a valid store or Drive URL.' };
    }
  }
  return { valid: true };
}

export function isValidGoogleDriveUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (parsed.hostname.includes('drive.google.com') || parsed.hostname.includes('docs.google.com'))
    );
  } catch {
    return false;
  }
}

export function extractGoogleDriveFileId(url: string): string | null {
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const openMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (openMatch) return openMatch[1];
  return null;
}

export function buildGoogleDriveDownloadUrl(url: string): string | null {
  const fileId = extractGoogleDriveFileId(url);
  if (!fileId) return null;
  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
}

export function calculateTotalDownloads(versions: Pick<ApkVersion, 'download_count'>[]): number {
  return versions.reduce((sum, v) => sum + (v.download_count || 0), 0);
}
