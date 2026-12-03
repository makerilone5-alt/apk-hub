import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNewApk,
  filterApksByQuery,
  sortVersionsDesc,
  resolveDownloadType,
  validateApkRequestInput,
  isValidGoogleDriveUrl,
  extractGoogleDriveFileId,
  buildGoogleDriveDownloadUrl,
  calculateTotalDownloads,
} from './apkRules';
import { formatFileSize, formatCompactDownloads } from './formatters';
import { generateWhatsAppShareUrl } from './whatsapp';
import type { ApkWithLatest, ApkVersion } from '../types';

test('isNewApk returns true within 7 days and false after 7 days', () => {
  const now = new Date('2026-12-02T12:00:00Z').getTime();
  assert.equal(isNewApk('2026-11-30T12:00:00Z', now), true);
  assert.equal(isNewApk('2026-11-25T12:00:00Z', now), true);
  assert.equal(isNewApk('2026-11-24T11:59:59Z', now), false);
});

test('filterApksByQuery filters by name, category, and version', () => {
  const sample: ApkWithLatest[] = [
    {
      id: '1',
      name: 'YouTube Vanced',
      developer: 'Team Vanced',
      description: 'Ad-free streaming',
      short_description: 'Ad-free video streaming',
      category: 'Media',
      tags: ['Media'],
      icon_url: null,
      latest_version_id: 'v1',
      total_downloads: 3412,
      is_published: true,
      created_at: '2026-11-30T00:00:00Z',
      updated_at: '2026-11-30T00:00:00Z',
      latest_version: {
        id: 'v1',
        apk_id: '1',
        version_number: 'v18.9.2',
        file_url: '/api/files/apks/vanced.apk',
        drive_url: null,
        file_size_mb: 48,
        storage_path: null,
        download_type: 'supabase',
        changelog: null,
        download_count: 3412,
        is_latest: true,
        is_published: true,
        release_date: '2025-01-15',
        created_at: '2026-11-30T00:00:00Z',
      },
    },
    {
      id: '2',
      name: 'Spotify Premium Mod',
      developer: 'Spotify Mod',
      description: 'Music streaming',
      short_description: 'Unlimited skips',
      category: 'Media',
      tags: ['Music'],
      icon_url: null,
      latest_version_id: 'v2',
      total_downloads: 1830,
      is_published: true,
      created_at: '2026-11-10T00:00:00Z',
      updated_at: '2026-11-10T00:00:00Z',
      latest_version: null,
    },
  ];

  assert.equal(filterApksByQuery(sample, '').length, 2);
  assert.equal(filterApksByQuery(sample, 'spotify').length, 1);
  assert.equal(filterApksByQuery(sample, 'v18.9.2')[0].id, '1');
  assert.equal(filterApksByQuery(sample, 'nonexistent').length, 0);
});

test('sortVersionsDesc puts is_latest first then orders by release_date desc', () => {
  const versions = [
    { id: '1', is_latest: false, release_date: '2024-11-02', created_at: '2024-11-02T00:00:00Z' },
    { id: '2', is_latest: true, release_date: '2025-01-15', created_at: '2025-01-15T00:00:00Z' },
    { id: '3', is_latest: false, release_date: '2024-12-10', created_at: '2024-12-10T00:00:00Z' },
  ] as ApkVersion[];

  const sorted = sortVersionsDesc(versions);
  assert.deepEqual(
    sorted.map((v) => v.id),
    ['2', '3', '1'],
  );
});

test('resolveDownloadType handles supabase, drive, and both', () => {
  assert.equal(resolveDownloadType('/file.apk', null), 'supabase');
  assert.equal(resolveDownloadType(null, 'https://drive.google.com/file/d/abc/view'), 'drive');
  assert.equal(resolveDownloadType('/file.apk', 'https://drive.google.com/file/d/abc/view'), 'both');
});

test('validateApkRequestInput enforces app_name, notes limit, and valid URL', () => {
  assert.equal(validateApkRequestInput({ app_name: '' }).valid, false);
  assert.equal(validateApkRequestInput({ app_name: 'Nova', notes: 'a'.repeat(301) }).valid, false);
  assert.equal(validateApkRequestInput({ app_name: 'Nova', store_link: 'not-a-url' }).valid, false);
  assert.equal(
    validateApkRequestInput({
      app_name: 'Nova Launcher',
      store_link: 'https://play.google.com/store/apps/details?id=com.teslacoilsw.launcher',
      notes: 'Best launcher',
    }).valid,
    true,
  );
});

test('Google Drive URL parsing and validation', () => {
  const driveUrl = 'https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view?usp=sharing';
  assert.equal(isValidGoogleDriveUrl(driveUrl), true);
  assert.equal(extractGoogleDriveFileId(driveUrl), '1aBcDeFgHiJkLmNoPqRsTuVwXyZ');
  assert.equal(
    buildGoogleDriveDownloadUrl(driveUrl),
    'https://drive.google.com/uc?export=download&id=1aBcDeFgHiJkLmNoPqRsTuVwXyZ',
  );
  assert.equal(buildGoogleDriveDownloadUrl('https://drive.google.com/drive/folders/not-a-file'), null);
  assert.equal(isValidGoogleDriveUrl('https://example.com/file.apk'), false);
});

test('calculateTotalDownloads, formatters, and WhatsApp share URL', () => {
  assert.equal(calculateTotalDownloads([{ download_count: 100 }, { download_count: 250 }]), 350);
  assert.equal(formatFileSize(48), '48 MB');
  assert.equal(formatCompactDownloads(3412), '3.4k downloads');
  const wa = generateWhatsAppShareUrl('YouTube Vanced', 'https://uakasha.hub/apk/1');
  assert.ok(wa.startsWith('https://wa.me/?text='));
  assert.ok(wa.includes('YouTube%20Vanced'));
});
