# 06_Implementation_Plan.md — Implementation Plan
# Uakasha APK Hub
# This is an INTERNAL BUILD ORDER for Google AI Studio. No phase-wise user prompts here.

---

## Instruction to AI Studio

Build the complete Uakasha APK Hub website in one continuous pass. Follow the order below internally. Use the UI Zip from Google Drive (`Uakasha_APK_Hub_UI_Stitch.zip`) as the visual source of truth for all components. Do not design anything independently — convert the Stitch HTML exactly into React + TypeScript.

---

## Build Order

### Step 1 — Project Setup
- Initialize Vite + React + TypeScript project
- Install dependencies: `react-router-dom`, `@supabase/supabase-js`, `lucide-react`, `tailwindcss`, `autoprefixer`, `postcss`
- Configure `tailwind.config.js` with ALL custom tokens from `design_system.md` in Zip (colors, typography, border-radius, spacing, animation durations)
- Set up `src/` folder structure exactly as defined in `02_TRD.md`
- Create `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Create `public/_redirects` with `/* /index.html 200`
- Create `.npmrc` in root with `legacy-peer-deps=true`
- Ensure `package-lock.json` is generated, no `bun.lock` / `bun.lockb`

### Step 2 — Design System & Base Components
- Extract all Tailwind classes from Stitch HTML files and confirm tokens in config
- Build reusable UI components from Zip HTML:
  - `Button.tsx` (all variants: primary, secondary, outlined, danger, icon-only, with-icon, loading state)
  - `Badge.tsx` (NEW, Published, Draft, New, Reviewed, Latest — all from Zip)
  - `Card.tsx` (white, shadow, border)
  - `Input.tsx` (with icon, error state, label)
  - `Textarea.tsx` (with char counter, error state)
  - `Select.tsx` (custom styled dropdown)
  - `Modal.tsx` (centered, backdrop, close button, focus trap)
  - `Spinner.tsx` (inline loading)
  - `ProgressBar.tsx` (upload progress)
  - `Toast.tsx` (success/error notification)
  - `SkeletonCard.tsx` (loading state for APK cards)

### Step 3 — Layout Components
Extract from Zip HTML:
- `PublicNavbar.tsx` — desktop nav from Screen 01 desktop (logo left, nav links right)
- `PublicMobileHeader.tsx` — mobile top bar from Screen 01 mobile (logo + hamburger)
- `PublicMobileNav.tsx` — mobile bottom nav (Home, Request APK icons + labels)
- `PublicMobileMenu.tsx` — full-screen mobile menu overlay from Screen 01 mobile
- `AdminSidebar.tsx` — 240px sidebar from Screen 05 desktop (logo, nav items with active state, logout at bottom)
- `AdminMobileHeader.tsx` — mobile top bar from Screen 05 mobile (hamburger + logo)
- `AdminMobileDrawer.tsx` — slide-out drawer from Screen 05 mobile (overlay + nav items)
- `Footer.tsx` — from Screen 01 desktop (copyright + Admin Login link)

### Step 4 — Supabase Client & Services
- `src/services/supabase.ts` — client init with env vars
- `src/services/authService.ts` — signIn, signOut, getSession
- `src/services/apkService.ts` — all APK CRUD operations as defined in `02_TRD.md`
- `src/services/storageService.ts` — file upload with progress, delete, getPublicUrl
- `src/services/requestService.ts` — submit, getAll, updateStatus, delete

### Step 5 — TypeScript Types & Hooks
- `src/types/index.ts` — Apk, ApkVersion, ApkRequest interfaces (exact column names from `05_Backend_Schema.md`)
- `src/hooks/useAuth.ts` — auth state, loading, session
- `src/hooks/useApks.ts` — APK list, detail, search
- `src/hooks/useRequests.ts` — requests list, status update

### Step 6 — Router & Auth Guard
- `src/router/AppRouter.tsx` — all 9 routes as defined in `02_TRD.md` and `03_App_Flow.md`
- `src/router/ProtectedRoute.tsx` — checks session, redirects to `/admin/login` if not authenticated

### Step 7 — Public Pages (from Zip HTML)
Build each page by converting the corresponding Stitch screen HTML:

**HomePage.tsx** (from `01_home_mobile` + `01_home_desktop`):
- Fetch published APKs sorted by `created_at DESC`
- Real-time search filter (client-side, no extra API call)
- "NEW" badge: `created_at` within last 7 days
- Download count display with `tabular-nums`
- WhatsApp share on each card: `generateWhatsAppShareUrl(apk.name, /apk/${apk.id})`
- Download button on card → navigates to APK detail page
- Skeleton loading state, empty state

**ApkDetailPage.tsx** (from `02_apkdetail_mobile` + `02_apkdetail_desktop`):
- Fetch APK by id + all versions
- 60/40 layout desktop, stacked mobile
- Download APK (Supabase): `window.open(file_url, '_blank')` + `incrementDownloadCount(versionId)`
- Download via Drive: `window.open(drive_url, '_blank')` + `incrementDownloadCount(versionId)` (show only if `drive_url` exists)
- WhatsApp share button
- Version History accordion (collapsed on mobile)
- Each version has its own download link
- Not found state

**RequestApkPage.tsx** (from `03_requestapk_mobile` + `03_requestapk_desktop`):
- Controlled form with validation
- Character counter on notes (max 300)
- Submit → `submitApkRequest()` → success state
- "Send Another Request" resets form

### Step 8 — Admin Pages (from Zip HTML)
Build each admin page by converting the corresponding Stitch screen HTML:

**AdminLoginPage.tsx** (from `04_adminlogin_mobile` + `04_adminlogin_desktop`):
- Controlled form
- Show/hide password toggle
- `signIn()` → redirect to `/admin/dashboard` on success
- Error banner on failure
- Redirect to dashboard if already logged in

**AdminDashboardPage.tsx** (from `05_admindashboard_mobile` + `05_admindashboard_desktop`):
- `getDashboardStats()` for 4 stat cards
- Recent APKs table (last 5)
- Recent Requests (last 3)
- Edit button → `/admin/apk/:id/edit`
- Delete with confirmation modal → `deleteApk()` + `deleteStorageFile()`
- Skeleton loading

**AdminUploadApkPage.tsx** (from `06_uploadapk_mobile` + `06_uploadapk_desktop`):
- Tab state: 'file' | 'drive'
- File tab: drag-drop zone, file input (`.apk` only), upload progress via `uploadApkFile(onProgress)`
- Drive tab: URL input + validation
- Icon upload with preview
- Full form with all metadata fields
- Save & Publish vs Save as Draft
- Error handling inline

**AdminEditApkPage.tsx** (from `07_editapk_mobile` + `07_editapk_desktop`):
- Fetch APK by id, pre-fill all fields
- Icon preview + change option
- File replacement tabs
- Current file info display
- Status toggle
- Update APK → `updateApk()` + `updateVersion()`
- Danger Zone: delete modal with "DELETE" text input confirmation
- "Manage Versions" link → `/admin/apk/:id/versions`

**AdminVersionHistoryPage.tsx** (from `08_versionhistory_mobile` + `08_versionhistory_desktop`):
- Fetch all versions for APK id
- Desktop table, mobile cards
- Edit version (inline or modal)
- Delete version with confirm
- Add New Version modal: upload toggle, file/link, changelog, is_latest toggle
- FAB on mobile, button on desktop

**AdminRequestsPage.tsx** (from `09_requestslist_mobile` + `09_requestslist_desktop`):
- Filter tabs with counts: All | New | Reviewed
- Desktop table, mobile cards
- Mark Reviewed → `updateRequestStatus()`
- Delete with confirm → `deleteRequest()`
- Empty state

### Step 9 — Utility Functions
- `src/utils/formatters.ts`: `formatFileSize(mb)`, `formatDownloadCount(n)`, `formatDate(isoString)`
- `src/utils/whatsapp.ts`: `generateWhatsAppShareUrl(name, url)`

### Step 10 — Polish & Final Checks
- Verify all routes navigate correctly
- Verify all loading/error/empty states render
- Verify ProtectedRoute blocks unauthenticated access to `/admin/*`
- Verify `.env.example` has correct variable names
- Verify `public/_redirects` exists
- Verify `package-lock.json` exists, no `bun.lock`
- Verify `.npmrc` with `legacy-peer-deps=true`
- Verify `npm run build` produces `dist/` folder with no TypeScript errors
- Verify no Supabase keys hardcoded anywhere

---

## Dependencies (package.json)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0",
    "@supabase/supabase-js": "^2.39.0",
    "lucide-react": "^0.303.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  }
}
```

---

## Cloudflare Pages Build Settings

| Setting | Value |
|---------|-------|
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Root directory | `/` (repo root) |
| Node.js version | 18 |
| Environment variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

---

## Final Checklist Before Export to GitHub

- [ ] All 9 pages built and routing correctly
- [ ] All public pages show correct Supabase data
- [ ] All admin pages protected and functional
- [ ] File upload works with progress bar
- [ ] Download count increments on each download click
- [ ] WhatsApp share generates correct URL
- [ ] "NEW" badge logic correct (7-day window)
- [ ] Mobile + Desktop layouts match Stitch Zip exactly
- [ ] No hardcoded Supabase keys
- [ ] `public/_redirects` present
- [ ] `.npmrc` with `legacy-peer-deps=true` present
- [ ] `package-lock.json` present, no `bun.lock`
- [ ] `npm run build` completes without errors
- [ ] TypeScript has no errors (`tsc --noEmit`)
