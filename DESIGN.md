---
version: "2.1"
name: "CSI GCET SB — Tech Student Community System"
description: "Crisp, flat, hand-designed technical community system for the Computer Society of India (CSI) GCET Student Branch. Built on a deep slate + royal blue + terracotta palette with Space Grotesk & DM Sans typography, 1.5px solid borders, and a WCAG 2.2 AA accessibility target."
colors:
  primary: "#2563eb"
  background: "#eef2f7"
  surface: "#ffffff"
  surface-strong: "#f1f5f9"
  border: "#e2e8f0"
  border-strong: "#cbd5e1"
  control: "#64748b"
  primary-hover: "#1d4ed8"
  success: "#166534"
  warning: "#854d0e"
  danger: "#991b1b"
  text: "#0f172a"
  text-muted: "#475569"
  accent: "#c2410c"
  on-primary: "#ffffff"
  on-surface: "#0f172a"
  on-accent: "#ffffff"
typography:
  h1:
    fontFamily: "'Space Grotesk', system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: "700"
    lineHeight: "1.08"
  body-md:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: "400"
    lineHeight: "1.6"
  label-caps:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: "600"
    letterSpacing: "0.06em"
  mono:
    fontFamily: "'Roboto Mono', ui-monospace, monospace"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "9999px"
spacing:
  base: "4px"
  sm: "8px"
  md: "16px"
  lg: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    minHeight: "44px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    border: "1.5px solid {colors.control}"
    rounded: "{rounded.md}"
    minHeight: "44px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    border: "1.5px solid {colors.border}"
    rounded: "{rounded.lg}"
    padding: "24px"
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    padding: "16px"
---

# CSI GCET SB Web Platform — `DESIGN.md`

## Overview

The CSI GCET Student Branch site uses a cool slate canvas, white surfaces, royal blue controls and restrained terracotta accents. Flat borders separate cards and form controls. The accessibility target is WCAG 2.2 AA.

The home page renders the lattice, statistics, activities and FAQ on the server. Use the API for counts, event availability and enrollment windows. Show real zero counts, distinguish empty results from unavailable services, and refresh enrollment status at the next opening or closing boundary. During session checks, reserve space for account actions. Signed-in users can open the dashboard. Guests can register or sign in.

---

## Colors (Design Tokens)

All colors MUST be referenced via CSS variables in `apps/web/src/styles/tokens.css` (mapped in `apps/web/tailwind.config.ts`). **Never hardcode hex/rgb literals in `.tsx` or `.css` files** (`npm run check:colors` enforces this).

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--color-bg` | `#eef2f7` | Flat cool slate-blue page canvas |
| `--color-surface` | `#ffffff` | Flat cards, navbar, footer, inputs |
| `--color-surface-raised` / `surface-strong` | `#f1f5f9` | Raised inner surfaces, secondary panels |
| `--color-border` | `#e2e8f0` | Default card and section borders |
| `--color-border-strong` | `#cbd5e1` | Card hover and secondary dividers |
| `--color-control` | `#64748b` | Button and field boundaries including auth |
| `--color-primary-hover` | `#1d4ed8` | Primary hover |
| `--color-success` | `#166534` | Positive status |
| `--color-warning` | `#854d0e` | Caution |
| `--color-danger` | `#991b1b` | Errors and destructive actions |
| `--color-text` | `#0f172a` | Primary text, headings, and dark branded panels |
| `--color-text-muted` | `#475569` | Secondary text, captions, placeholders |
| `--color-primary` | `#2563eb` | Primary actions, active highlights, focus borders |
| `--color-on-primary` | `#ffffff` | White text/icons on `--color-primary` (`5.17:1` WCAG AA) |
| `--color-accent` | `#c2410c` | Restrained warm terracotta accent (`5.18:1` with white text) |
| `--color-on-accent` | `#ffffff` | White text/icons on `--color-accent` |
| `--color-focus` | `#2563eb` | Keyboard `:focus-visible` outline color |

> **Accessibility Note:** Body text must maintain **≥ 4.5:1** contrast and large text/UI components **≥ 3:1** (`npm run check:contrast`). Never rely on color alone to convey meaning.

---

## Typography

- Use Space Grotesk for headings, DM Sans for body copy and Roboto Mono for codes, identifiers and short technical labels. Import the pinned Fontsource variable packages in the root layout. Their CSS uses `font-display: swap` and bundles the font files with the site.
- The home headline scales from 36px to 60px. Shared page titles scale from 30px to 36px. Body copy defaults to 16px with 1.6 line height. Keep readable labels at 12px or larger.
- Allow headings, action groups and long identifiers to wrap. Avoid fixed heights on text containers.

## Layout, spacing and borders

Use a 4px spacing grid. Shared cards use 24px padding, a 12px radius and a 1.5px border. Interactive cards strengthen the border on hover and use the primary color when a child receives focus. Keep the keyboard outline visible against both light surfaces and the dark authentication panel.

The sticky header is 64px tall. Guest links expand at 768px and signed-in links at 1280px. The compact menu reports its expanded state, closes when focus leaves the header and returns focus to its trigger on Escape. Authentication routes use a slim mobile header and a split layout at 1024px. A skip link targets the single focusable main landmark in both layouts.

Test at 320, 360, 390, 768, 1024, 1280, 1440 and 1920 CSS pixels. Keep page content within the viewport. Use a named, keyboard-scrollable `TableRegion` for wide tables. Dialogs scroll internally and stay within 90% of the dynamic viewport height.

## Components and interactions

- Use `Button` for actions and `ButtonLink` for navigation. Small, medium and large buttons have minimum heights of 36, 44 and 48px. Auth submit buttons fill their column and use the large size. Primary buttons use white text on blue. Secondary buttons use a white surface and the control border. Ghost actions use muted text.
- Use `Input`, `Select`, `Textarea` and `PasswordInput` with a visible label. Standard single-line fields are 48px tall with an 8px radius. Mark required fields with a dot and the native required attribute. Connect hints and errors with `aria-describedby` and announce validation errors with `role="alert"`.
- Provide a named password visibility toggle. Registration and reset forms announce the checklist as the user types. Explain statuses with text alongside color.
- Show a labeled loading state, an empty state for successful queries without results and a retry action for recoverable failures. Prevent duplicate submissions while a mutation is pending. Native modal dialogs contain keyboard focus and return it on dismissal.
- Gate navigation and administrative actions by the current session. The API enforces access. Keep credential results, account forms, diagnostics and protected pages out of search indexes.

## Motion and copy

Honor reduced motion for transitions, loading indicators and press effects. Keep the home headline and counters static. Write direct action labels and use plain language for errors and recovery instructions.

## Verification

Run the release checks in [the README](README.md#run-checks) sequentially. Review the [browser references](tests/browser/README.md) before accepting visual changes. Automated checks complement manual keyboard, screen-reader and device testing.
