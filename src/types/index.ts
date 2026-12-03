export type ApkCategory = 'Social' | 'Media' | 'Games' | 'Productivity' | 'Tools' | 'Other';

export type DownloadType = 'supabase' | 'drive' | 'both';

export type RequestStatus = 'new' | 'reviewed';

export interface Apk {
  id: string;
  name: string;
  developer: string;
  description: string;
  short_description: string;
  category: ApkCategory | string;
  tags: string[];
  icon_url: string | null;
  icon_storage_path?: string | null;
  icon_preset?: 'play_circle' | 'chat' | 'music_note' | 'movie' | 'photo_filter' | 'android';
  latest_version_id: string | null;
  total_downloads: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApkVersion {
  id: string;
  apk_id: string;
  version_number: string;
  file_url: string | null;
  drive_url: string | null;
  file_size_mb: number | null;
  storage_path: string | null;
  file_name?: string | null;
  download_type: DownloadType;
  changelog: string | null;
  download_count: number;
  is_latest: boolean;
  is_published: boolean;
  release_date: string;
  created_at: string;
}

export interface ApkWithLatest extends Apk {
  latest_version: ApkVersion | null;
}

export interface ApkRequest {
  id: string;
  app_name: string;
  category: string | null;
  store_link: string | null;
  notes: string | null;
  status: RequestStatus;
  created_at: string;
}

export interface DashboardStats {
  totalApks: number;
  totalDownloads: number;
  pendingRequests: number;
  storageUsedMb: number;
  storageLimitMb: number;
}

export interface CreateApkInput {
  name: string;
  developer?: string;
  description: string;
  short_description?: string;
  category: string;
  tags?: string[];
  icon_url?: string | null;
  icon_storage_path?: string | null;
  icon_preset?: Apk['icon_preset'];
  is_published: boolean;
  version_number: string;
  file_url?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  drive_url?: string | null;
  file_size_mb?: number | null;
  changelog?: string | null;
}

export interface UpdateApkInput {
  name?: string;
  developer?: string;
  description?: string;
  short_description?: string;
  category?: string;
  tags?: string[];
  icon_url?: string | null;
  icon_storage_path?: string | null;
  is_published?: boolean;
  version_number?: string;
  file_url?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  drive_url?: string | null;
  file_size_mb?: number | null;
  changelog?: string | null;
}

export interface CreateVersionInput {
  apk_id: string;
  version_number: string;
  file_url?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  drive_url?: string | null;
  file_size_mb?: number | null;
  changelog?: string | null;
  is_latest: boolean;
}

export interface UpdateVersionInput {
  version_number?: string;
  file_url?: string | null;
  storage_path?: string | null;
  file_name?: string | null;
  drive_url?: string | null;
  file_size_mb?: number | null;
  changelog?: string | null;
  is_latest?: boolean;
  is_published?: boolean;
}

export interface SubmitRequestInput {
  app_name: string;
  category?: string | null;
  store_link?: string | null;
  notes?: string | null;
}

export interface AiAnalysisResponse {
  answer: string;
  model: string;
  thinkingLevel: string;
}

export interface AdminUser {
  email: string;
  name?: string;
  provider: 'credentials' | 'google';
}
