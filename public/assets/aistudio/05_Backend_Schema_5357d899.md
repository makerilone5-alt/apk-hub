# 05_Backend_Schema.md — Backend Schema & Database Plan
# Uakasha APK Hub
# NOTE: This is a planning document only. ChatGPT will create this database in Supabase later.

---

## 1. Database: Supabase PostgreSQL

---

## 2. Tables

### 2.1 `apks`

Stores the main APK entry (one row per app, regardless of versions).

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Unique APK identifier |
| `name` | `text` | NOT NULL | App name e.g. "YouTube Vanced" |
| `developer` | `text` | NOT NULL, default `''` | Developer/publisher name |
| `description` | `text` | NOT NULL | Full app description |
| `short_description` | `text` | NOT NULL, default `''` | Short summary (max 200 chars) |
| `category` | `text` | NOT NULL | One of: Social, Media, Games, Productivity, Tools, Other |
| `tags` | `text[]` | NOT NULL, default `'{}'` | Array of tag strings |
| `icon_url` | `text` | NULLABLE | Public URL of app icon (Supabase Storage) |
| `icon_storage_path` | `text` | NULLABLE | Internal Supabase Storage path for deletion |
| `latest_version_id` | `uuid` | FK → `apk_versions.id`, NULLABLE | Points to latest published version |
| `total_downloads` | `integer` | NOT NULL, default `0` | Sum of all version downloads (updated by trigger) |
| `is_published` | `boolean` | NOT NULL, default `false` | True = visible to public |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Creation timestamp |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | Last update timestamp |

**Indexes:**
- `idx_apks_is_published` on `is_published` (for fast public listing query)
- `idx_apks_created_at` on `created_at DESC` (for newest-first ordering)
- `idx_apks_name` on `name` (for search)

---

### 2.2 `apk_versions`

Stores each version of an APK. One APK can have many versions.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Unique version identifier |
| `apk_id` | `uuid` | NOT NULL, FK → `apks.id` ON DELETE CASCADE | Parent APK |
| `version_number` | `text` | NOT NULL | e.g. "v18.9.2" |
| `file_url` | `text` | NULLABLE | Supabase Storage public URL for APK file |
| `storage_path` | `text` | NULLABLE | Internal Supabase path for file deletion |
| `drive_url` | `text` | NULLABLE | Google Drive shareable link |
| `download_type` | `text` | NOT NULL, default `'supabase'` | 'supabase' \| 'drive' \| 'both' |
| `file_size_mb` | `numeric(8,2)` | NULLABLE | File size in MB |
| `changelog` | `text` | NULLABLE | What's new in this version |
| `download_count` | `integer` | NOT NULL, default `0` | Downloads for this specific version |
| `is_latest` | `boolean` | NOT NULL, default `false` | True = current latest version |
| `is_published` | `boolean` | NOT NULL, default `true` | Can hide individual versions |
| `release_date` | `date` | NOT NULL, default `current_date` | Release date |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Creation timestamp |

**Indexes:**
- `idx_apk_versions_apk_id` on `apk_id` (for fetching versions of one APK)
- `idx_apk_versions_is_latest` on `(apk_id, is_latest)` (for quick latest version lookup)
- `idx_apk_versions_release_date` on `release_date DESC`

**Constraints:**
- CHECK: `download_type IN ('supabase', 'drive', 'both')`
- CHECK: at least one of `file_url` or `drive_url` must be non-null (enforced in app logic)

---

### 2.3 `apk_requests`

Stores APK requests submitted by public users.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Unique request identifier |
| `app_name` | `text` | NOT NULL | Requested app name |
| `category` | `text` | NULLABLE | One of the category options |
| `store_link` | `text` | NULLABLE | Play Store / App Store URL |
| `notes` | `text` | NULLABLE | User message, max 300 chars (enforced in app) |
| `status` | `text` | NOT NULL, default `'new'` | 'new' \| 'reviewed' |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Submission timestamp |

**Indexes:**
- `idx_apk_requests_status` on `status`
- `idx_apk_requests_created_at` on `created_at DESC`

**Constraints:**
- CHECK: `status IN ('new', 'reviewed')`

---

## 3. Relationships

```
apks (1) ──────────── (many) apk_versions
  id ──────────────────────── apk_id (FK)
  latest_version_id ←──────── id (self-referential FK, nullable)

apk_requests — standalone table, no FK relationships
```

---

## 4. Database Triggers & Functions

### 4.1 `update_apk_total_downloads`
**Trigger:** AFTER INSERT OR UPDATE ON `apk_versions`
**Purpose:** Recalculate and update `apks.total_downloads` whenever any version's `download_count` changes.

```sql
-- Function
CREATE OR REPLACE FUNCTION update_apk_total_downloads()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE apks
  SET total_downloads = (
    SELECT COALESCE(SUM(download_count), 0)
    FROM apk_versions
    WHERE apk_id = NEW.apk_id
  )
  WHERE id = NEW.apk_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
CREATE TRIGGER trg_update_total_downloads
AFTER INSERT OR UPDATE OF download_count ON apk_versions
FOR EACH ROW EXECUTE FUNCTION update_apk_total_downloads();
```

### 4.2 `update_apks_updated_at`
**Trigger:** BEFORE UPDATE ON `apks`
**Purpose:** Auto-update `updated_at` timestamp.

```sql
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_apks_updated_at
BEFORE UPDATE ON apks
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

### 4.3 `ensure_single_latest_version`
**Trigger:** BEFORE INSERT OR UPDATE ON `apk_versions`
**Purpose:** When a version is set as `is_latest = true`, set all other versions of the same APK to `is_latest = false`.

```sql
CREATE OR REPLACE FUNCTION ensure_single_latest_version()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_latest = true THEN
    UPDATE apk_versions
    SET is_latest = false
    WHERE apk_id = NEW.apk_id AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_single_latest
BEFORE INSERT OR UPDATE OF is_latest ON apk_versions
FOR EACH ROW EXECUTE FUNCTION ensure_single_latest_version();
```

---

## 5. Row Level Security (RLS) Policies

RLS must be ENABLED on all tables. All policies below must be created.

### `apks` table

```sql
ALTER TABLE apks ENABLE ROW LEVEL SECURITY;

-- Public can read published APKs only
CREATE POLICY "Public read published apks"
ON apks FOR SELECT
TO anon
USING (is_published = true);

-- Admin (authenticated) can do everything
CREATE POLICY "Admin full access on apks"
ON apks FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
```

### `apk_versions` table

```sql
ALTER TABLE apk_versions ENABLE ROW LEVEL SECURITY;

-- Public can read versions of published APKs
CREATE POLICY "Public read versions of published apks"
ON apk_versions FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1 FROM apks
    WHERE apks.id = apk_versions.apk_id
    AND apks.is_published = true
  )
);

-- Public can increment download count (UPDATE download_count only)
CREATE POLICY "Public can increment download count"
ON apk_versions FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);
-- Note: In app code, only UPDATE download_count column, never others

-- Admin full access
CREATE POLICY "Admin full access on apk_versions"
ON apk_versions FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
```

### `apk_requests` table

```sql
ALTER TABLE apk_requests ENABLE ROW LEVEL SECURITY;

-- Public can insert requests (submit form)
CREATE POLICY "Public can submit requests"
ON apk_requests FOR INSERT
TO anon
WITH CHECK (true);

-- Public cannot read requests
-- Admin can read and manage all requests
CREATE POLICY "Admin full access on requests"
ON apk_requests FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);
```

---

## 6. Supabase Storage

### Bucket: `apk-files`

| Setting | Value |
|---------|-------|
| Bucket name | `apk-files` |
| Public | Yes (public read) |
| Max file size | 524288000 bytes (500 MB) |
| Allowed MIME types | `application/vnd.android.package-archive` (`.apk`) |

**Storage Paths:**
- APK files: `apks/{apk_id}/{version_id}_{filename}.apk`
- App icons: `icons/{apk_id}/icon.{ext}`

**Storage Policies:**

```sql
-- Public can read (download) all files
CREATE POLICY "Public read apk-files"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'apk-files');

-- Authenticated (admin) can upload
CREATE POLICY "Admin upload apk-files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'apk-files');

-- Authenticated (admin) can delete
CREATE POLICY "Admin delete apk-files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'apk-files');
```

---

## 7. Supabase Auth Settings

- Enable Email provider (email + password)
- Disable user signups from public (no open registration)
- Admin user created manually in Supabase Auth dashboard:
  - Email: admin's email
  - Password: strong password
- No email confirmation required for admin user (confirm manually in dashboard)
- Session expiry: default (1 week)

---

## 8. Environment Variables for Cloudflare

After Supabase project is created, these values are needed in Cloudflare Pages:

| Variable Name | Where to Find |
|--------------|---------------|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → anon/public key |

**Never use the `service_role` key in frontend code.**
