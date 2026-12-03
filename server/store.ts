import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Apk,
  ApkRequest,
  ApkVersion,
  ApkWithLatest,
  CreateApkInput,
  CreateVersionInput,
  DashboardStats,
  SubmitRequestInput,
  UpdateApkInput,
  UpdateVersionInput,
} from '../src/types';
import { calculateTotalDownloads, resolveDownloadType, sortVersionsDesc } from '../src/utils/apkRules';

interface DatabaseSchema {
  apks: Apk[];
  versions: ApkVersion[];
  requests: ApkRequest[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'uakasha-db.json');
export const UPLOADS_APKS_DIR = path.join(DATA_DIR, 'uploads', 'apks');
export const UPLOADS_ICONS_DIR = path.join(DATA_DIR, 'uploads', 'icons');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_APKS_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_ICONS_DIR, { recursive: true });
}

function createSeedDatabase(): DatabaseSchema {
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();
  const fifteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString();
  const twentyDaysAgo = new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000).toISOString();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const apks: Apk[] = [
    {
      id: 'youtube-vanced',
      name: 'YouTube Vanced',
      developer: 'Team Vanced',
      description:
        'YouTube Vanced is a popular modified Android client offering ad-free video streaming, built-in SponsorBlock, true AMOLED dark mode, Picture-in-Picture, and background audio playback without a subscription.',
      short_description:
        'Ad-free video streaming with SponsorBlock, AMOLED dark theme, and background play.',
      category: 'Media',
      tags: ['Media', 'Video', 'Free'],
      icon_url: null,
      icon_preset: 'play_circle',
      latest_version_id: 'ver-yt-18-9-2',
      total_downloads: 3412,
      is_published: true,
      created_at: twoDaysAgo,
      updated_at: twoDaysAgo,
    },
    {
      id: 'gbwhatsapp',
      name: 'GBWhatsApp',
      developer: 'AlexMods',
      description:
        'Enhanced messaging client with custom themes, dual-account support, extended media sharing limits, anti-revoke messages, and granular privacy controls for Android.',
      short_description:
        'Enhanced messaging client with custom themes, dual-account support, and privacy controls.',
      category: 'Social',
      tags: ['Social', 'Messaging', 'Free'],
      icon_url: null,
      icon_preset: 'chat',
      latest_version_id: 'ver-gb-9-65',
      total_downloads: 2140,
      is_published: true,
      created_at: tenDaysAgo,
      updated_at: tenDaysAgo,
    },
    {
      id: 'spotify-premium-mod',
      name: 'Spotify Premium Mod',
      developer: 'xManager Team',
      description:
        'Stream millions of tracks and podcasts with unlimited skips, on-demand track selection, high-bitrate audio streaming, and an uncluttered ad-free listening interface.',
      short_description:
        'Stream millions of tracks with unlimited skips, high-bitrate audio, and zero ads.',
      category: 'Media',
      tags: ['Media', 'Music', 'Free'],
      icon_url: null,
      icon_preset: 'music_note',
      latest_version_id: 'ver-sp-8-8-0',
      total_downloads: 1830,
      is_published: true,
      created_at: fifteenDaysAgo,
      updated_at: fifteenDaysAgo,
    },
    {
      id: 'tiktok-lite',
      name: 'TikTok Lite',
      developer: 'ByteDance Pte. Ltd.',
      description:
        'Fast, data-saving short video feed built for smooth playback on any Android device with lower RAM usage, compact APK footprint, and offline video caching.',
      short_description:
        'Fast, data-saving short video feed built for smooth playback on any Android device.',
      category: 'Media',
      tags: ['Media', 'Short Video', 'Lite'],
      icon_url: null,
      icon_preset: 'movie',
      latest_version_id: 'ver-tt-30-2-1',
      total_downloads: 980,
      is_published: true,
      created_at: twentyDaysAgo,
      updated_at: twentyDaysAgo,
    },
    {
      id: 'snapseed-pro',
      name: 'Snapseed Pro',
      developer: 'Nik Software',
      description:
        'Professional RAW and DNG photo editor with 29 precision tools, selective brush adjustments, healing tool, perspective correction, and studio-grade film presets.',
      short_description:
        'Professional RAW photo editor with selective adjustments, healing brush, and film presets.',
      category: 'Productivity',
      tags: ['Productivity', 'Photography', 'Free'],
      icon_url: null,
      icon_preset: 'photo_filter',
      latest_version_id: 'ver-sn-2-21',
      total_downloads: 1450,
      is_published: true,
      created_at: thirtyDaysAgo,
      updated_at: thirtyDaysAgo,
    },
  ];

  const versions: ApkVersion[] = [
    {
      id: 'ver-yt-18-9-2',
      apk_id: 'youtube-vanced',
      version_number: 'v18.9.2',
      file_url: '/api/files/apks/youtube_vanced_18.9.2.apk',
      drive_url: 'https://drive.google.com/file/d/1UakashaYouTubeVanced1892/view?usp=sharing',
      file_size_mb: 48,
      storage_path: 'youtube_vanced_18.9.2.apk',
      file_name: 'youtube_vanced_18.9.2.apk',
      download_type: 'both',
      changelog:
        'Updated SponsorBlock API endpoints for faster intro and sponsor segment skipping.\nFixed Return YouTube Dislike count rendering on Shorts and standard videos.\nImproved background playback stability on Android 14 devices.',
      download_count: 1317,
      is_latest: true,
      is_published: true,
      release_date: '2025-01-15',
      created_at: twoDaysAgo,
    },
    {
      id: 'ver-yt-18-8-0',
      apk_id: 'youtube-vanced',
      version_number: 'v18.8.0',
      file_url: null,
      drive_url: 'https://drive.google.com/file/d/1UakashaYouTubeVanced1880/view?usp=sharing',
      file_size_mb: 46,
      storage_path: null,
      file_name: 'youtube_vanced_18.8.0.apk',
      download_type: 'drive',
      changelog: 'Added AMOLED black theme refinements and MicroG handshake retry logic.',
      download_count: 1205,
      is_latest: false,
      is_published: true,
      release_date: '2024-12-10',
      created_at: fifteenDaysAgo,
    },
    {
      id: 'ver-yt-18-7-1',
      apk_id: 'youtube-vanced',
      version_number: 'v18.7.1',
      file_url: '/api/files/apks/youtube_vanced_18.7.1.apk',
      drive_url: null,
      file_size_mb: 45,
      storage_path: 'youtube_vanced_18.7.1.apk',
      file_name: 'youtube_vanced_18.7.1.apk',
      download_type: 'supabase',
      changelog: 'Initial Android 14 compatibility patch and swipe gesture controls.',
      download_count: 890,
      is_latest: false,
      is_published: true,
      release_date: '2024-11-02',
      created_at: thirtyDaysAgo,
    },
    {
      id: 'ver-gb-9-65',
      apk_id: 'gbwhatsapp',
      version_number: 'v9.65',
      file_url: '/api/files/apks/gbwhatsapp_9.65.apk',
      drive_url: 'https://drive.google.com/file/d/1UakashaGBWhatsApp965/view?usp=sharing',
      file_size_mb: 52,
      storage_path: 'gbwhatsapp_9.65.apk',
      file_name: 'gbwhatsapp_9.65.apk',
      download_type: 'both',
      changelog: 'Improved anti-ban protection, HD media sharing up to 100MB, and custom chat bubble styles.',
      download_count: 2140,
      is_latest: true,
      is_published: true,
      release_date: '2025-01-10',
      created_at: tenDaysAgo,
    },
    {
      id: 'ver-sp-8-8-0',
      apk_id: 'spotify-premium-mod',
      version_number: 'v8.8.0',
      file_url: '/api/files/apks/spotify_mod_8.8.0.apk',
      drive_url: null,
      file_size_mb: 38,
      storage_path: 'spotify_mod_8.8.0.apk',
      file_name: 'spotify_mod_8.8.0.apk',
      download_type: 'supabase',
      changelog: 'Unlocked lyrics sync, high-bitrate streaming preset, and smoother offline queue UI.',
      download_count: 1830,
      is_latest: true,
      is_published: true,
      release_date: '2025-01-05',
      created_at: fifteenDaysAgo,
    },
    {
      id: 'ver-tt-30-2-1',
      apk_id: 'tiktok-lite',
      version_number: 'v30.2.1',
      file_url: '/api/files/apks/tiktok_lite_30.2.1.apk',
      drive_url: 'https://drive.google.com/file/d/1UakashaTikTokLite3021/view?usp=sharing',
      file_size_mb: 61,
      storage_path: 'tiktok_lite_30.2.1.apk',
      file_name: 'tiktok_lite_30.2.1.apk',
      download_type: 'both',
      changelog: 'Reduced cold start latency on 2GB RAM devices and lowered background cache footprint.',
      download_count: 980,
      is_latest: true,
      is_published: true,
      release_date: '2024-12-28',
      created_at: twentyDaysAgo,
    },
    {
      id: 'ver-sn-2-21',
      apk_id: 'snapseed-pro',
      version_number: 'v2.21',
      file_url: '/api/files/apks/snapseed_pro_2.21.apk',
      drive_url: null,
      file_size_mb: 29,
      storage_path: 'snapseed_pro_2.21.apk',
      file_name: 'snapseed_pro_2.21.apk',
      download_type: 'supabase',
      changelog: 'Added support for newer camera RAW profiles and improved export sharpening.',
      download_count: 1450,
      is_latest: true,
      is_published: true,
      release_date: '2024-12-18',
      created_at: thirtyDaysAgo,
    },
  ];

  const requests: ApkRequest[] = [
    {
      id: 'req-1',
      app_name: 'Nova Launcher',
      category: 'Productivity',
      store_link: 'https://play.google.com/store/apps/details?id=com.teslacoilsw.launcher',
      notes: 'Please add this, best launcher',
      status: 'new',
      created_at: '2025-01-20T10:30:00Z',
    },
    {
      id: 'req-2',
      app_name: 'Kinemaster Pro',
      category: 'Media',
      store_link: null,
      notes: 'Need video editor mod',
      status: 'new',
      created_at: '2025-01-18T14:15:00Z',
    },
    {
      id: 'req-3',
      app_name: 'Bitwarden Password Manager',
      category: 'Tools',
      store_link: 'https://play.google.com/store/apps/details?id=com.x8bit.bitwarden',
      notes: 'Latest stable universal APK build for de-Googled Android',
      status: 'new',
      created_at: '2025-01-17T08:45:00Z',
    },
    {
      id: 'req-4',
      app_name: '1.1.1.1 VPN',
      category: 'Tools',
      store_link: null,
      notes: null,
      status: 'reviewed',
      created_at: '2025-01-15T16:00:00Z',
    },
  ];

  return { apks, versions, requests };
}

function readDb(): DatabaseSchema {
  ensureDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw) as DatabaseSchema;
}

function writeDb(db: DatabaseSchema): void {
  ensureDirs();
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function attachLatest(apk: Apk, versions: ApkVersion[]): ApkWithLatest {
  const apkVersions = sortVersionsDesc(versions.filter((v) => v.apk_id === apk.id));
  const latest =
    apkVersions.find((v) => v.id === apk.latest_version_id) ||
    apkVersions.find((v) => v.is_latest) ||
    apkVersions[0] ||
    null;
  return {
    ...apk,
    latest_version: latest,
  };
}

export function listPublishedApks(): ApkWithLatest[] {
  const db = readDb();
  return db.apks
    .filter((a) => a.is_published)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((apk) => attachLatest(apk, db.versions));
}

export function listAllApks(): ApkWithLatest[] {
  const db = readDb();
  return db.apks
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((apk) => attachLatest(apk, db.versions));
}

export function getApkDetail(id: string): { apk: ApkWithLatest; versions: ApkVersion[] } | null {
  const db = readDb();
  const apk = db.apks.find((a) => a.id === id);
  if (!apk) return null;
  const versions = sortVersionsDesc(db.versions.filter((v) => v.apk_id === id));
  return {
    apk: attachLatest(apk, db.versions),
    versions,
  };
}

export function createApkRecord(input: CreateApkInput): ApkWithLatest {
  const db = readDb();
  const now = new Date().toISOString();
  const apkId = crypto.randomUUID();
  const versionId = crypto.randomUUID();

  const downloadType = resolveDownloadType(input.file_url, input.drive_url);

  const newVersion: ApkVersion = {
    id: versionId,
    apk_id: apkId,
    version_number: input.version_number.trim() || 'v1.0.0',
    file_url: input.file_url || null,
    drive_url: input.drive_url || null,
    file_size_mb: input.file_size_mb ?? null,
    storage_path: input.storage_path || null,
    file_name: input.file_name || null,
    download_type: downloadType,
    changelog: input.changelog?.trim() || null,
    download_count: 0,
    is_latest: true,
    is_published: true,
    release_date: now.slice(0, 10),
    created_at: now,
  };

  const newApk: Apk = {
    id: apkId,
    name: input.name.trim(),
    developer: input.developer?.trim() || 'Independent Developer',
    description: input.description?.trim() || input.short_description?.trim() || '',
    short_description: input.short_description?.trim() || input.description?.trim().slice(0, 200) || '',
    category: input.category || 'Tools',
    tags: input.tags && input.tags.length > 0 ? input.tags : [input.category || 'Tools', 'Free'],
    icon_url: input.icon_url || null,
    icon_storage_path: input.icon_storage_path || null,
    icon_preset: input.icon_preset || 'android',
    latest_version_id: versionId,
    total_downloads: 0,
    is_published: Boolean(input.is_published),
    created_at: now,
    updated_at: now,
  };

  db.apks.unshift(newApk);
  db.versions.unshift(newVersion);
  writeDb(db);
  return attachLatest(newApk, db.versions);
}

export function updateApkRecord(id: string, input: UpdateApkInput): ApkWithLatest | null {
  const db = readDb();
  const idx = db.apks.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const existing = db.apks[idx];
  const now = new Date().toISOString();

  const updatedApk: Apk = {
    ...existing,
    name: input.name !== undefined ? input.name.trim() : existing.name,
    developer: input.developer !== undefined ? input.developer.trim() : existing.developer,
    description: input.description !== undefined ? input.description.trim() : existing.description,
    short_description:
      input.short_description !== undefined
        ? input.short_description.trim()
        : existing.short_description,
    category: input.category !== undefined ? input.category : existing.category,
    tags: input.tags !== undefined ? input.tags : existing.tags,
    icon_url: input.icon_url !== undefined ? input.icon_url : existing.icon_url,
    icon_storage_path:
      input.icon_storage_path !== undefined
        ? input.icon_storage_path
        : existing.icon_storage_path,
    is_published: input.is_published !== undefined ? input.is_published : existing.is_published,
    updated_at: now,
  };

  db.apks[idx] = updatedApk;

  if (
    existing.latest_version_id &&
    (input.version_number !== undefined ||
      input.file_url !== undefined ||
      input.drive_url !== undefined ||
      input.file_size_mb !== undefined ||
      input.changelog !== undefined)
  ) {
    const vIdx = db.versions.findIndex((v) => v.id === existing.latest_version_id);
    if (vIdx !== -1) {
      const existingVer = db.versions[vIdx];
      const nextFileUrl = input.file_url !== undefined ? input.file_url : existingVer.file_url;
      const nextDriveUrl = input.drive_url !== undefined ? input.drive_url : existingVer.drive_url;
      db.versions[vIdx] = {
        ...existingVer,
        version_number:
          input.version_number !== undefined
            ? input.version_number.trim()
            : existingVer.version_number,
        file_url: nextFileUrl,
        storage_path:
          input.storage_path !== undefined ? input.storage_path : existingVer.storage_path,
        file_name: input.file_name !== undefined ? input.file_name : existingVer.file_name,
        drive_url: nextDriveUrl,
        download_type: resolveDownloadType(nextFileUrl, nextDriveUrl),
        file_size_mb:
          input.file_size_mb !== undefined ? input.file_size_mb : existingVer.file_size_mb,
        changelog: input.changelog !== undefined ? input.changelog : existingVer.changelog,
      };
    }
  }

  writeDb(db);
  return attachLatest(updatedApk, db.versions);
}

export function deleteApkRecord(id: string): boolean {
  const db = readDb();
  const apk = db.apks.find((a) => a.id === id);
  if (!apk) return false;

  const versionsToDelete = db.versions.filter((v) => v.apk_id === id);
  for (const v of versionsToDelete) {
    if (v.storage_path) {
      const fullPath = path.join(UPLOADS_APKS_DIR, path.basename(v.storage_path));
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
  }
  if (apk.icon_storage_path) {
    const iconPath = path.join(UPLOADS_ICONS_DIR, path.basename(apk.icon_storage_path));
    if (fs.existsSync(iconPath)) {
      fs.unlinkSync(iconPath);
    }
  }

  db.apks = db.apks.filter((a) => a.id !== id);
  db.versions = db.versions.filter((v) => v.apk_id !== id);
  writeDb(db);
  return true;
}

export function createVersionRecord(input: CreateVersionInput): ApkVersion | null {
  const db = readDb();
  const apkIdx = db.apks.findIndex((a) => a.id === input.apk_id);
  if (apkIdx === -1) return null;

  const now = new Date().toISOString();
  const versionId = crypto.randomUUID();
  const downloadType = resolveDownloadType(input.file_url, input.drive_url);

  if (input.is_latest) {
    db.versions = db.versions.map((v) =>
      v.apk_id === input.apk_id ? { ...v, is_latest: false } : v,
    );
    db.apks[apkIdx].latest_version_id = versionId;
  }

  const newVersion: ApkVersion = {
    id: versionId,
    apk_id: input.apk_id,
    version_number: input.version_number.trim(),
    file_url: input.file_url || null,
    drive_url: input.drive_url || null,
    file_size_mb: input.file_size_mb ?? null,
    storage_path: input.storage_path || null,
    file_name: input.file_name || null,
    download_type: downloadType,
    changelog: input.changelog?.trim() || null,
    download_count: 0,
    is_latest: Boolean(input.is_latest),
    is_published: true,
    release_date: now.slice(0, 10),
    created_at: now,
  };

  db.apks[apkIdx].updated_at = now;
  db.versions.unshift(newVersion);
  writeDb(db);
  return newVersion;
}

export function updateVersionRecord(versionId: string, input: UpdateVersionInput): ApkVersion | null {
  const db = readDb();
  const idx = db.versions.findIndex((v) => v.id === versionId);
  if (idx === -1) return null;

  const existing = db.versions[idx];
  const nextFileUrl = input.file_url !== undefined ? input.file_url : existing.file_url;
  const nextDriveUrl = input.drive_url !== undefined ? input.drive_url : existing.drive_url;

  if (input.is_latest) {
    db.versions = db.versions.map((v) =>
      v.apk_id === existing.apk_id ? { ...v, is_latest: v.id === versionId } : v,
    );
    const apkIdx = db.apks.findIndex((a) => a.id === existing.apk_id);
    if (apkIdx !== -1) {
      db.apks[apkIdx].latest_version_id = versionId;
      db.apks[apkIdx].updated_at = new Date().toISOString();
    }
  }

  const updated: ApkVersion = {
    ...existing,
    version_number:
      input.version_number !== undefined ? input.version_number.trim() : existing.version_number,
    file_url: nextFileUrl,
    storage_path: input.storage_path !== undefined ? input.storage_path : existing.storage_path,
    file_name: input.file_name !== undefined ? input.file_name : existing.file_name,
    drive_url: nextDriveUrl,
    download_type: resolveDownloadType(nextFileUrl, nextDriveUrl),
    file_size_mb: input.file_size_mb !== undefined ? input.file_size_mb : existing.file_size_mb,
    changelog: input.changelog !== undefined ? input.changelog : existing.changelog,
    is_latest: input.is_latest !== undefined ? input.is_latest : existing.is_latest,
    is_published: input.is_published !== undefined ? input.is_published : existing.is_published,
  };

  db.versions[idx] = updated;
  writeDb(db);
  return updated;
}

export function deleteVersionRecord(versionId: string): boolean {
  const db = readDb();
  const target = db.versions.find((v) => v.id === versionId);
  if (!target) return false;

  if (target.storage_path) {
    const fullPath = path.join(UPLOADS_APKS_DIR, path.basename(target.storage_path));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  db.versions = db.versions.filter((v) => v.id !== versionId);
  const remaining = sortVersionsDesc(db.versions.filter((v) => v.apk_id === target.apk_id));

  if (target.is_latest && remaining.length > 0) {
    const nextLatestId = remaining[0].id;
    db.versions = db.versions.map((v) =>
      v.id === nextLatestId ? { ...v, is_latest: true } : v,
    );
    const apkIdx = db.apks.findIndex((a) => a.id === target.apk_id);
    if (apkIdx !== -1) {
      db.apks[apkIdx].latest_version_id = nextLatestId;
    }
  }

  const apkIdx = db.apks.findIndex((a) => a.id === target.apk_id);
  if (apkIdx !== -1) {
    db.apks[apkIdx].total_downloads = calculateTotalDownloads(
      db.versions.filter((v) => v.apk_id === target.apk_id),
    );
  }

  writeDb(db);
  return true;
}

export function incrementVersionDownload(versionId: string): {
  version: ApkVersion;
  total_downloads: number;
} | null {
  const db = readDb();
  const idx = db.versions.findIndex((v) => v.id === versionId);
  if (idx === -1) return null;

  db.versions[idx].download_count += 1;
  const apkId = db.versions[idx].apk_id;
  const apkVersions = db.versions.filter((v) => v.apk_id === apkId);
  const total = calculateTotalDownloads(apkVersions);

  const apkIdx = db.apks.findIndex((a) => a.id === apkId);
  if (apkIdx !== -1) {
    db.apks[apkIdx].total_downloads = total;
  }

  writeDb(db);
  return {
    version: db.versions[idx],
    total_downloads: total,
  };
}

export function listRequests(): ApkRequest[] {
  const db = readDb();
  return db.requests
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function createRequestRecord(input: SubmitRequestInput): ApkRequest {
  const db = readDb();
  const record: ApkRequest = {
    id: crypto.randomUUID(),
    app_name: input.app_name.trim(),
    category: input.category?.trim() || 'Other',
    store_link: input.store_link?.trim() || null,
    notes: input.notes?.trim() || null,
    status: 'new',
    created_at: new Date().toISOString(),
  };
  db.requests.unshift(record);
  writeDb(db);
  return record;
}

export function updateRequestStatusRecord(id: string, status: 'new' | 'reviewed'): ApkRequest | null {
  const db = readDb();
  const idx = db.requests.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  db.requests[idx].status = status;
  writeDb(db);
  return db.requests[idx];
}

export function deleteRequestRecord(id: string): boolean {
  const db = readDb();
  const before = db.requests.length;
  db.requests = db.requests.filter((r) => r.id !== id);
  if (db.requests.length === before) return false;
  writeDb(db);
  return true;
}

export function bulkDeleteRequestRecords(ids: string[]): number {
  const db = readDb();
  const idSet = new Set(ids);
  const before = db.requests.length;
  db.requests = db.requests.filter((r) => !idSet.has(r.id));
  const deleted = before - db.requests.length;
  if (deleted > 0) writeDb(db);
  return deleted;
}

export function computeDashboardStats(): DashboardStats {
  const db = readDb();
  const totalApks = db.apks.length;
  const totalDownloads = db.apks.reduce((sum, a) => sum + (a.total_downloads || 0), 0);
  const pendingRequests = db.requests.filter((r) => r.status === 'new').length;
  const storageUsedMb = Math.round(
    db.versions.reduce((sum, v) => sum + (v.file_url ? v.file_size_mb || 0 : 0), 0),
  );
  return {
    totalApks,
    totalDownloads,
    pendingRequests,
    storageUsedMb,
    storageLimitMb: 1024,
  };
}
