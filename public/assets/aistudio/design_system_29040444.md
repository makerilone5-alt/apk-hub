---
name: "Uakasha APK Hub"
description: "Clean, modern, trustworthy light-theme design system for the Uakasha APK Hub distribution platform."
---

# Uakasha APK Hub — Design System

## Overview

Uakasha APK Hub is a professional APK distribution platform designed to feel trustworthy, fast, and minimal—like a polished app store. It pairs crisp white card surfaces on a cool `#F7F9FC` page background with confident `#2563EB` primary actions, `#10B981` download/success cues, and clean Inter typography.

## Colors

- **Background / Surface:** `#FFFFFF` for cards, modals, and navbars; `#F7F9FC` (`page-bg`) for main page and section backgrounds.
- **Primary (`#2563EB` / hover `#1D4ED8`):** Primary CTAs, links, active navigation states, and focus rings.
- **Accent / Download (`#10B981` / hover `#059669`):** Download buttons, verified badges, and success states.
- **Neutrals & Borders:** `#0F172A` for primary text, `#64748B` for secondary text, `#E2E8F0` for borders and dividers.
- **Status:** `#EF4444` for errors and destructive actions; `#F59E0B` for warnings.

```yaml
colors:
  primary: "#2563EB"
  primary-dark: "#1D4ED8"
  on-primary: "#FFFFFF"
  accent: "#10B981"
  accent-dark: "#047857"
  on-accent: "#0F172A"
  surface: "#FFFFFF"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  page-bg: "#F7F9FC"
  surface-dim: "#F8FAFC"
  surface-container: "#F1F5F9"
  background: "#FFFFFF"
  text-primary: "#0F172A"
  text-secondary: "#475569"
  text-muted: "#475569"
  border: "#E2E8F0"
  outline: "#E2E8F0"
  border-subtle: "#F1F5F9"
  error: "#DC2626"
  error-bg: "#FEF2F2"
  warning: "#F59E0B"
  warning-bg: "#FFFBEB"
  success: "#10B981"
  success-bg: "#ECFDF5"
  primary-soft: "#EFF6FF"
```

## Typography

**Inter** is used across all headings, body copy, and UI controls for high legibility at every size. **JetBrains Mono** is used for version tags (`v18.9.2`), file sizes, and technical metadata.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
  headline-md:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

8px base grid. Desktop uses a 1280px max-width container with 48px vertical section padding and a 240px persistent left sidebar on Admin screens. Mobile uses 16px–24px outer padding and single-column stacked layouts.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
```

## Elevation & Depth

Soft, subtle elevation (`0 2px 12px rgba(0,0,0,0.07)`) on white cards paired with crisp `1px` `#E2E8F0` borders. Never harsh drop shadows. Modals use a centered white surface with a soft backdrop overlay.

## Shapes

Consistent modern radii: `8px` (`rounded-lg`) for buttons and inputs, `12px` (`rounded-xl`) for cards, `16px` (`rounded-2xl`) for modals, and `9999px` (`rounded-full`) for pill badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 8px
  xl: 12px
  2xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Fast `150ms ease-out` transitions on buttons, links, and focus rings; `250ms ease-in-out` for drawers, accordions, and modals.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

Professional, direct, and approachable. Use clear action verbs ("Download APK", "Send Request", "Save & Publish"), realistic app metadata, and `tabular-nums` for download counts, file sizes, and dates.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`

## Do's and Don'ts

- **Do:** Use named tokens from `tailwind.config.js` (`bg-page-bg`, `bg-surface`, `text-text-primary`, `bg-primary`, `bg-accent-dark`, `border-border`).
- **Do:** Keep all 18 frames (Mobile 375px & Desktop 1440px) visually consistent with shared Public and Admin shells.
- **Don't:** Use arbitrary hex values, generic Tailwind palette classes (`bg-blue-600`, `text-slate-500`), or lorem ipsum.
