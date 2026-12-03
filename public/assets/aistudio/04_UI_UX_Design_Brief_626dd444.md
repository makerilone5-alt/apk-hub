# 04_UI_UX_Design_Brief.md — UI/UX Design Brief
# Uakasha APK Hub

---

## ⚠️ CRITICAL INSTRUCTION FOR AI STUDIO

**The file `Uakasha_APK_Hub_UI_Stitch.zip` attached from Google Drive is the SINGLE SOURCE OF TRUTH for all UI design.**

You MUST:
- Take the HTML code from each screen folder in the Zip and convert it into React + TypeScript components
- Keep ALL colors, typography, spacing, border-radius, shadows, and layout EXACTLY as they are in the Zip HTML files
- Copy the Tailwind token configuration from the Zip HTML files into `tailwind.config.js`
- Do NOT design anything from scratch
- Do NOT change any color, font, card style, button style, or layout structure
- Do NOT add your own design decisions — the design is already done

The Zip contains 18 HTML files (9 screens × Mobile + Desktop). Use them as the visual and structural blueprint for every React page and component.

---

## 1. Design System (from `design_system.md` in Zip)

### Color Palette

```js
// tailwind.config.js — colors (exact values from Stitch)
colors: {
  'primary':           '#2563EB',   // Primary buttons, links, active states
  'primary-dark':      '#1D4ED8',   // Hover on primary
  'on-primary':        '#FFFFFF',   // Text on primary buttons
  'accent':            '#10B981',   // Download button, success, verified
  'accent-dark':       '#047857',   // Hover on download button
  'on-accent':         '#0F172A',
  'surface':           '#FFFFFF',   // Cards, navbar, modals
  'on-surface':        '#0F172A',
  'on-surface-variant':'#475569',
  'page-bg':           '#F7F9FC',   // Main page background
  'surface-dim':       '#F8FAFC',
  'surface-container': '#F1F5F9',
  'background':        '#FFFFFF',
  'text-primary':      '#0F172A',
  'text-secondary':    '#475569',
  'text-muted':        '#475569',
  'border':            '#E2E8F0',
  'outline':           '#E2E8F0',
  'border-subtle':     '#F1F5F9',
  'error':             '#DC2626',
  'error-bg':          '#FEF2F2',
  'warning':           '#F59E0B',
  'warning-bg':        '#FFFBEB',
  'success':           '#10B981',
  'success-bg':        '#ECFDF5',
  'primary-soft':      '#EFF6FF',
}
```

### Typography

```js
// tailwind.config.js — fontFamily
fontFamily: {
  'display':  ['"Inter"', 'sans-serif'],
  'headline': ['"Inter"', 'sans-serif'],
  'title':    ['"Inter"', 'sans-serif'],
  'body':     ['"Inter"', 'sans-serif'],
  'label':    ['"Inter"', 'sans-serif'],
  'mono':     ['"JetBrains Mono"', 'monospace'],
}
// Google Fonts to load: Inter (300,400,500,600,700), JetBrains Mono (500)
```

Font size tokens (apply as custom fontSize in Tailwind config — exact values from Stitch):
- `display-lg`: 44px/700, `display-lg-mobile`: 30px/700
- `headline-lg`: 32px/700, `headline-md`: 24px/600, `headline-sm`: 20px/600
- `title-lg`: 18px/600, `title-md`: 16px/600
- `body-md`: 16px/400, `body-sm`: 14px/400
- `label-lg`: 14px/600, `label-sm`: 12px/500
- `mono-sm`: 12px/500 (JetBrains Mono)

### Border Radius

```js
borderRadius: {
  'sm':      '4px',
  'DEFAULT': '8px',
  'md':      '8px',
  'lg':      '8px',
  'xl':      '12px',   // Cards
  '2xl':     '16px',   // Modals
  'full':    '9999px', // Badges, pills, FAB
}
```

### Shadows & Elevation
- Cards: `box-shadow: 0 2px 12px rgba(0,0,0,0.07)` with `1px solid #E2E8F0` border
- Modals: same card shadow + backdrop overlay `rgba(0,0,0,0.4)`
- FAB: `box-shadow: 0 4px 16px rgba(0,0,0,0.12)`

### Motion
```js
transitionDuration: {
  'state-change':   '150ms',  // Buttons, links, focus rings
  'surface-enter':  '250ms',  // Drawers, modals, accordions
}
transitionTimingFunction: {
  'state-change':   'ease-out',
  'surface-enter':  'ease-in-out',
}
```

### Spacing Base
8px grid. Key spacing values: `4px (xs)`, `8px (sm)`, `16px (md)`, `24px (lg)`, `32px (xl)`, `48px (2xl)`

---

## 2. Screen-to-Route Mapping

| Zip Folder | Screen Name | Route | React Component | Mobile Frame | Desktop Frame |
|-----------|-------------|-------|----------------|--------------|---------------|
| `01_home_mobile` / `01_home_desktop` | Home | `/` | `HomePage.tsx` | ✅ | ✅ |
| `02_apkdetail_mobile` / `02_apkdetail_desktop` | APK Detail | `/apk/:id` | `ApkDetailPage.tsx` | ✅ | ✅ |
| `03_requestapk_mobile` / `03_requestapk_desktop` | Request APK | `/request` | `RequestApkPage.tsx` | ✅ | ✅ |
| `04_adminlogin_mobile` / `04_adminlogin_desktop` | Admin Login | `/admin/login` | `AdminLoginPage.tsx` | ✅ | ✅ |
| `05_admindashboard_mobile` / `05_admindashboard_desktop` | Admin Dashboard | `/admin/dashboard` | `AdminDashboardPage.tsx` | ✅ | ✅ |
| `06_uploadapk_mobile` / `06_uploadapk_desktop` | Upload APK | `/admin/upload` | `AdminUploadApkPage.tsx` | ✅ | ✅ |
| `07_editapk_mobile` / `07_editapk_desktop` | Edit APK | `/admin/apk/:id/edit` | `AdminEditApkPage.tsx` | ✅ | ✅ |
| `08_versionhistory_mobile` / `08_versionhistory_desktop` | Version History | `/admin/apk/:id/versions` | `AdminVersionHistoryPage.tsx` | ✅ | ✅ |
| `09_requestslist_mobile` / `09_requestslist_desktop` | Requests List | `/admin/requests` | `AdminRequestsPage.tsx` | ✅ | ✅ |

---

## 3. Component Extraction from Zip

Extract these reusable components from the Zip HTML into `src/components/`:

### UI Components (`src/components/ui/`)
| Component | From Zip | Description |
|-----------|----------|-------------|
| `Button.tsx` | All screens | primary, secondary, outlined, danger, icon-only variants |
| `Badge.tsx` | Screens 01, 05, 09 | pill badges: NEW, Published, Draft, New, Reviewed, Latest |
| `Card.tsx` | Screens 01, 05 | APK card with shadow and border |
| `Input.tsx` | Screens 03, 04, 06, 07 | text input with optional icon, error state |
| `Textarea.tsx` | Screens 03, 06, 07 | textarea with char counter |
| `Select.tsx` | Screens 03, 06 | dropdown select |
| `Modal.tsx` | Screens 07, 08 | centered overlay modal with backdrop |
| `Spinner.tsx` | Screens 04, 06 | loading spinner for buttons |
| `ProgressBar.tsx` | Screen 06 | file upload progress bar |
| `Toast.tsx` | Post-action | success/error toast notification |
| `SkeletonCard.tsx` | Screen 01 | loading skeleton for APK cards |

### Layout Components (`src/components/layout/`)
| Component | Used In |
|-----------|---------|
| `PublicNavbar.tsx` | Screens 01, 02, 03 (desktop top nav) |
| `PublicMobileNav.tsx` | Screens 01, 02, 03 (mobile bottom nav) |
| `PublicMobileHeader.tsx` | Screens 01, 02, 03 (mobile top bar + hamburger) |
| `AdminSidebar.tsx` | Screens 05-09 (desktop 240px sidebar) |
| `AdminMobileHeader.tsx` | Screens 05-09 (mobile top bar) |
| `AdminMobileDrawer.tsx` | Screens 05-09 (mobile slide-out drawer) |
| `Footer.tsx` | Screen 01 (desktop) |

### APK-Specific Components (`src/components/apk/`)
| Component | From Zip | Used In |
|-----------|----------|---------|
| `ApkCard.tsx` | Screen 01 | Home page grid item |
| `ApkDownloadCard.tsx` | Screen 02 | Detail page download sidebar |
| `VersionHistoryItem.tsx` | Screen 02 | Detail page version list row |
| `AdminApkRow.tsx` | Screen 05 | Dashboard table row |
| `VersionRow.tsx` | Screen 08 | Admin version history row/card |
| `RequestCard.tsx` | Screen 09 | Admin requests list item |

---

## 4. Responsive Behavior

| Breakpoint | Behavior |
|-----------|----------|
| Mobile (`< 768px`) | Single column layouts, bottom navigation (public), slide-out drawer (admin), stacked cards |
| Tablet (`768px–1023px`) | 2-column APK grid, sidebar hidden (admin uses drawer) |
| Desktop (`≥ 1024px`) | 3-column APK grid, 240px fixed sidebar (admin), max-width 1280px container |

**Mobile-specific UI from Zip:**
- Public pages: fixed bottom nav with 2 items (Home, Request APK)
- Admin pages: hamburger top-left → slide-out drawer overlay
- Download buttons full-width stacked
- Version History collapsed by default (accordion)
- FAB (floating action button) for "Add New Version" on Screen 08

**Desktop-specific UI from Zip:**
- Persistent top navbar for public pages (max-w-7xl container)
- 240px fixed left sidebar for admin pages
- APK detail: 60/40 two-column layout (content / download card)
- Dashboard: 4-column stats grid + data table

---

## 5. Key UI Patterns from Zip

### APK Card (Screen 01)
- White card, `12px` radius, `0 2px 12px rgba(0,0,0,0.07)` shadow, `1px border #E2E8F0`
- 64px square APK icon with `8px` radius
- App name: `title-md` / 16px 600 weight
- Version badge: `mono-sm` font (JetBrains Mono), `primary-soft` background
- Download count: `label-sm`, `text-muted`, `tabular-nums`
- Download button: green (`accent-dark`), full-width on mobile
- WhatsApp share: `10px × 10px` icon button, `surface` background, `border`

### Download Card (Screen 02)
- Supabase download: large green button (`accent-dark` bg, white text)
- Drive link: secondary outlined button with Drive icon
- WhatsApp share: `success-bg` background, `accent-dark` text

### Admin Sidebar (Screens 05–09)
- Width: `240px` (w-60), `surface` bg, right `border #E2E8F0`
- Active nav item: `primary-soft` bg, `primary` text, `primary` left border `2px`
- Logout item at bottom, `error` text color

### Upload Zone (Screen 06)
- Dashed border `2px dashed #E2E8F0`, `12px` radius, `page-bg` background
- Upload icon (cloud_upload from Material Symbols)
- Hover state: `primary-soft` background, `primary` dashed border

### Delete Confirmation Modal (Screen 07)
- Modal `2xl` radius (16px), centered, backdrop
- Text input inside modal requiring user to type "DELETE"
- Confirm button: `error` background, disabled until input matches

---

## 6. Icons

The Zip uses **Material Symbols Outlined** (loaded via Google Fonts CDN). In React, replace with **Lucide React** equivalents:

| Material Symbol (Zip) | Lucide React |
|----------------------|-------------|
| `download` | `Download` |
| `cloud_upload` | `Upload` / `CloudUpload` |
| `edit` | `Pencil` |
| `delete` | `Trash2` |
| `search` | `Search` |
| `menu` | `Menu` |
| `close` | `X` |
| `arrow_back` | `ArrowLeft` |
| `add` | `Plus` |
| `check_circle` | `CheckCircle` |
| `lock` | `Lock` |
| `visibility` / `visibility_off` | `Eye` / `EyeOff` |
| `expand_more` | `ChevronDown` |
| `share` (WhatsApp) | Custom WhatsApp SVG or `Share2` |
| `open_in_new` | `ExternalLink` |

---

## 7. Accessibility Notes

- All interactive elements have `aria-label` (as in Zip HTML)
- Focus ring: `2px solid #2563EB` offset `2px`
- Color contrast meets WCAG AA
- Form inputs have associated `<label>` elements
- Modal traps focus when open
- Images have descriptive `alt` text
- Buttons not relying solely on color — icons + labels used

---

## 8. Known Zip Characteristics for AI Studio

- Stitch uses `material-symbols-outlined` via CDN — replace with `lucide-react` in React
- Stitch uses inline Tailwind CDN — copy config to `tailwind.config.js` and use proper Vite + PostCSS setup
- Some interactive states (hover, focus, active) are shown as separate static elements in Zip — combine into single React components with conditional classes
- Mobile drawer in admin is a separate div with `transform translate-x` for slide-in animation — keep this pattern
- Progress bar in Screen 06 is a separate UI state — implement with React state (`uploadProgress: number`)
- All `data-design-text-token` attributes in Zip HTML are reference comments — not needed in React output
