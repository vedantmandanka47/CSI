---
version: "2.0"
name: "CSI GCET SB — Tech Student Community System"
description: "Crisp, flat, hand-designed technical community system for the Computer Society of India (CSI) GCET Student Branch. Built on a deep slate + royal blue + terracotta palette with Space Grotesk & DM Sans typography, 1.5px solid borders, and strict WCAG 2.2 AA accessibility."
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
    fontSize: "4rem"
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
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    border: "1.5px solid {colors.control}"
    rounded: "{rounded.md}"
    height: "48px"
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

This is the authoritative design specification for the **Computer Society of India (CSI) – GCET Student Branch** web platform. It defines a **crisp, flat, student-built technical community aesthetic**—prioritizing clarity, strong typography, 1.5px solid borders, and strict **WCAG 2.2 AA** accessibility over decorative templates, gradient blobs, or glassmorphism.

- **Structural Base:** Flat `#eef2f7` canvas with crisp `#ffffff` surfaces, `1.5px` solid borders, and a split-screen layout for authentication routes (`/login`, `/register`, `/forgot-password`, `/verify-email`, `/reset-password`).
- **Core Purpose:** End-to-end student branch operations (membership registration, events & ticketing, attendance verification, digital ID & passport, committee workspaces, term rollover, audit logs). Every widget and line of copy must serve a real user task—zero corporate filler or decorative badges.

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

- **Display / Headings:** `'Space Grotesk', system-ui, sans-serif` (tight tracking `tracking-tight`, left-aligned)
- **Body:** `'DM Sans', system-ui, sans-serif` (`1rem`, line-height `1.6`)
- **Monospace:** `'Roboto Mono', ui-monospace, monospace` (terminal snippets, codes, IDs)
- **Minimum Size:** Never render readable text smaller than `0.75rem` (`12px`).

---

## Layout, Spacing & Borders

- **4px Base Grid:** Use multiples `4px`, `8px`, `16px`, `24px`, `32px`, `48px`.
- **Responsive Breakpoints:** Collapse multi-column grids and navigation cleanly below `768px` (`md:`). Test at `360px`, `768px`, and `1440px` with zero horizontal overflow.
- **Surfaces & Depth:** Prefer crisp `1.5px` solid borders (`border-[1.5px] border-border`) and flat `#ffffff` surfaces over drop shadows or glassmorphism blur. On dark branded panels (such as auth split-screen left panels), use a subtle `32px` grid (`--color-auth-navy-subtle`) and a small monospace terminal detail.

---

## Components & Interactions

- **Navigation Bar:** Flat `--color-surface` bar with `1.5px` bottom border, CSI GCET logo on the left, plain-language links, and `shrink-0` auth controls. Hidden on `(auth)` routes (`/login`, `/register`, `/forgot-password`, `/verify-email`, `/reset-password`), which show only a small logo + `"Back to home"` link.
- **Buttons:**
  - **Primary (`.btn--primary` / `AuthButton`):** `--color-primary` background, `--color-on-primary` (`#ffffff`) text, `8px` radius, `48px` (`h-12`) on auth forms, crisp press state (`active:scale-[0.99]`), inline spinner when loading, disabled `opacity-50`.
  - **Secondary (`.btn`):** `--color-surface` background with `1.5px` `--color-control` border and `--color-text`.
  - Every interactive control MUST show a visible `:focus-visible` outline or ring.
- **Cards (`.card`):** Flat `--color-surface` background, `1.5px solid var(--color-border)`, `12px–16px` radius, `24px` padding. Interactive cards highlight border to `--color-border-strong` on hover.
- **Forms & Inputs (`AuthInput`, `PasswordInput`):**
  - `48px` (`h-12`) height, `1.5px` solid border (`--color-auth-border`), `6px–8px` radius (no pill inputs), `--color-surface` background.
  - Top-aligned `<label htmlFor="...">` with a subtle primary dot for required fields (or `"optional"` in muted text for optional fields).
  - Password fields include an accessible show/hide eye toggle; registration uses an inline live checklist + strength bar.
  - Inline errors include an `AlertCircle` icon alongside text (`role="alert"`).

---

## Motion & Copy

- **Reduced Motion:** Always honor `@media (prefers-reduced-motion: reduce)` (`motion-reduce:transition-none`, `motion-reduce:animate-none`).
- **Voice & Copy:** Direct, friendly, student-community voice. Avoid corporate filler ("Account Proofing", "Member Portal", "Welcome to our platform"), decorative eyebrow capsules above `<h1>`, and emoji icons.
- **Verification:** Always run `npm run check:colors`, `npm run check:contrast`, `npm run check:content`, `npm run typecheck`, `npm run lint`, and `npm run build`.
