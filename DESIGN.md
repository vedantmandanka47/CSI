---
version: "alpha"
name: "Flat 2.0 / Semi-flat — CSI GCET SB"
description: "Flat 2.0 / Semi-flat visual system for the Computer Society of India (CSI) GCET Student Branch web platform. Flat foundation with subtle shadows and depth cues restored; long/ghost shadows, subtle gradients, and strict WCAG 2.2 AA accessibility."
colors:
  primary: "#2563eb"
  background: "#eef2f7"
  surface: "#ffffff"
  surface-strong: "#f1f5f9"
  border: "#e2e8f0"
  text: "#0f172a"
  text-muted: "#475569"
  accent: "#c2410c"
  on-primary: "#ffffff"
  on-surface: "#0f172a"
  on-accent: "#ffffff"
typography:
  h1:
    fontFamily: "'Roboto', system-ui, sans-serif"
    fontSize: "4rem"
    fontWeight: "700"
    lineHeight: "1.05"
  body-md:
    fontFamily: "'Roboto', 'Google Sans', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: "400"
    lineHeight: "1.6"
  label-caps:
    fontFamily: "'Roboto', 'Google Sans', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: "600"
    letterSpacing: "0.06em"
  mono:
    fontFamily: "'Roboto Mono', ui-monospace, monospace"
rounded:
  sm: "4px"
  md: "8px"
  lg: "16px"
  pill: "9999px"
spacing:
  base: "4px"
  sm: "8px"
  md: "16px"
  lg: "32px"
shadows:
  sm: "0 1px 2px rgba(15, 23, 42, 0.05), 0 4px 8px rgba(15, 23, 42, 0.05)"
  md: "0 2px 4px rgba(15, 23, 42, 0.06), 0 10px 24px rgba(15, 23, 42, 0.09)"
  lg: "0 4px 8px rgba(15, 23, 42, 0.08), 0 24px 48px rgba(15, 23, 42, 0.13)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "16px"
  button-secondary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: "16px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: "24px"
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    padding: "16px"
---

# CSI GCET SB Web Platform — `DESIGN.md`

## Overview

This is the authoritative design specification for the **Computer Society of India (CSI) – GCET Student Branch** web platform. It combines the **Flat 2.0 / Semi-flat** visual system with strict **WCAG 2.2 AA** accessibility and task-oriented UX rules so any developer or AI assistant can build consistent, readable, production-ready pages.

- **Category:** Morphism (Flat 2.0 / Semi-flat)
- **Structural Base:** Application shell with top navigation, layered card surfaces, and responsive grid
- **Core Purpose:** End-to-end student branch operations (membership registration, events & ticketing, attendance verification, digital ID & passport, committee workspaces, term rollover, audit logs). Avoid decorative or AI-generated filler—every widget, icon, and line of copy must serve a real user task.

**Defining Traits:**

- Flat foundation with subtle shadows and depth cues restored
- Long/ghost shadows and subtle, restrained highlights
- Clear affordances without skeuomorphic textures or gaudy glows
- Layered card surfaces on a cool light-gray canvas

---

## Colors (Design Tokens)

All colors MUST be referenced via CSS variables in `apps/web/src/styles/tokens.css` (and mapped in `apps/web/tailwind.config.ts`). **Never hardcode hex/rgb literals in components or pages** (`npm run check:colors` enforces this).

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--color-bg` | `#eef2f7` | Soft slate-blue canvas background (with subtle Flat 2.0 ambient tint & dot grid) |
| `--color-surface` | `#ffffff` | Cards, navbar, modals, panels |
| `--color-surface-raised` / `surface-strong` | `#f1f5f9` | Raised inner surfaces, input backgrounds |
| `--color-border` | `#e2e8f0` | Subtle dividers and card/input borders |
| `--color-text` | `#0f172a` | Primary body and heading text |
| `--color-text-muted` | `#475569` | Secondary text, captions, placeholders |
| `--color-primary` | `#2563eb` | Primary actions, active highlights, focus rings |
| `--color-on-primary` | `#ffffff` | White text/icons on `--color-primary` (`5.17:1` WCAG AA) |
| `--color-accent` | `#c2410c` | Secondary accents, badges, highlights |
| `--color-on-accent` | `#ffffff` | White text/icons on `--color-accent` (`5.18:1` WCAG AA) |
| `--color-on-surface` | `#0f172a` | High-contrast text/icons on `--color-surface` |
| `--color-focus` | `#2563eb` | Keyboard `:focus-visible` outline color |

> **Accessibility Note:** Body text must maintain **≥ 4.5:1** contrast and large text/UI components **≥ 3:1** (`npm run check:contrast`). Never rely on color alone to convey meaning.

---

## Typography

- **Display / Headings:** `'Roboto', system-ui, sans-serif`
- **Body:** `'Roboto', 'Google Sans', system-ui, sans-serif`
- **Monospace:** `'Roboto Mono', ui-monospace, monospace`

**Scale & Rules:**

- **H1 / Display:** `4rem` (hero) down to responsive `1.5rem–2.25rem` on internal pages, weight `700`, line-height `1.05`.
- **Body:** `1rem` (`16px`), weight `400`, line-height `1.6`. Aim for **45–75 characters** per line in prose blocks.
- **Labels / Caps:** `0.75rem` (`12px`), weight `600`, uppercase, letter-spacing `0.06em`.
- **Minimum Size:** Never render readable text smaller than `0.75rem` (`12px`).

---

## Layout, Spacing & Elevation

- **4px Base Grid:** Use multiples `4px`, `8px` (`sm`), `16px` (`md`), `24px` (card padding), `32px` (`lg`), `48px` (section gaps).
- **Responsive Breakpoints:** Collapse multi-column grids and navigation below **`768px`** (`md:`). No horizontal overflow at `320px`, `480px`, `768px`, or `1024px`.
- **Radii:** `sm: 4px` (inputs/badges), `md: 8px` (buttons), `lg: 16px` (cards/panels), `pill: 9999px` (pills).
- **Ghost Shadows (Elevation):**
  - **Resting (`--shadow-sm`):** `0 1px 2px rgba(28, 36, 48, 0.06), 0 4px 8px rgba(28, 36, 48, 0.06)`
  - **Hover / Lifted (`--shadow-md`):** `0 2px 4px rgba(28, 36, 48, 0.07), 0 10px 24px rgba(28, 36, 48, 0.10)`
  - **Modal / Overlay (`--shadow-lg`):** `0 4px 8px rgba(28, 36, 48, 0.08), 0 24px 48px rgba(28, 36, 48, 0.14)`

---

## Components & Interactions

- **Navigation Bar:** Sticky light `--color-surface` bar with subtle border/shadow, CSI GCET logo on the left, plain-language links (`Home`, `Events`, `Dashboard`, `Workspaces`, `Team`, `About`), role-gated controls, and a keyboard-accessible mobile drawer below `768px`.
- **Buttons:**
  - **Primary (`.btn-primary`):** `--color-primary` background, `--color-on-primary` text, `8px` radius, subtle shadow, hover lift, active press, disabled `opacity-50 cursor-not-allowed`.
  - **Secondary / Default (`.btn-secondary` / `.btn`):** `--color-surface` or `--color-accent` with `--color-on-accent`, clear border/shadow, hover lift, active press.
  - Every button MUST show a visible `:focus-visible` outline (`2px solid var(--color-focus)`). Never use `focus:outline-none` without a visible `focus-visible:ring-*` replacement.
- **Cards (`.card`):** `--color-surface` background, `1px solid var(--color-border)`, `16px` radius, `24px` padding, resting `--shadow-sm`, and subtle hover lift (`translateY(-2px)` + `--shadow-md`) for interactive cards.
- **Forms & Inputs:**
  - Background `--color-surface-raised` (`#f4f6fa`), `1px solid var(--color-border)`, `4px` radius (`--radius-sm`).
  - Focus state: `--color-primary` border + `0 0 0 3px rgba(63, 109, 240, 0.18)` ring.
  - **Persistent `<label htmlFor="...">` above every input** (including search inputs, or `aria-label` when visually compact—never placeholder-only).
  - Mark required fields with `*` and display inline field errors + a top `role="alert"` summary without clearing user input.
- **Imagery & Icons:** Use real CSI/GCET photos and consistent stroke icons accompanied by visible labels or `aria-label`. All `<img>`/`<Image>` elements must have meaningful `alt` text (`alt=""` only if purely decorative).

---

## Motion & Accessibility

- **Reduced Motion:** Always honor `@media (prefers-reduced-motion: reduce)`—disable non-essential transitions, hover lifts, and decorative animations (`animate-pulse`, `animate-ping`, etc.).
- **Keyboard Navigation:** Semantic HTML5 (`<header>`, `<nav>`, `<main>`, `<footer>`, `<button>`), logical tab order, no keyboard traps.
- **Content Tone:** Formal, concise, action-oriented student/professional copy. Zero placeholder text (`Lorem ipsum`, fake metrics, or generic filler).

---

## Do's and Don'ts

- **Do:** Follow the CSS tokens, `4px` spacing grid, ghost shadows, and structural composition.
- **Do:** Maintain WCAG 2.2 AA contrast and `@media (prefers-reduced-motion: reduce)`.
- **Do:** Verify changes with `npm run check:colors`, `npm run check:contrast`, and `npm run check:content`.
- **Avoid:** Hardcoding colors, suppressing focus outlines, placeholder-only inputs, or using Flat 2.0 shadows/gradients as decoration without functional hierarchy.
