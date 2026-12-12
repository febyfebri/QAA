---
name: "TestFlow Developer Workspace"
description: "A crisp, compact developer-tool design system inspired by Linear and Playwright UI, supporting both light and dark modes with indigo primary accents, semantic QA status colors, Inter UI typography, and Red Hat Mono for selectors and logs."
---

## Overview

TestFlow is built for QA engineers and software developers who spend hours authoring, debugging, and triaging end-to-end browser tests. The interface prioritizes information density, rapid scannability, and zero visual noise—evoking the precision of Linear and Playwright UI.

- **Brand Personality:** Analytical, crisp, reliable, and fast.
- **Target Audience:** QA automation engineers, frontend developers, and release leads.
- **Design Style:** Modern developer-tool minimalism. Flat tonal layers separated by subtle 1px hairline borders, compact 8px-grid spacing, 8px corner radii on containers and controls, and restrained color where semantic hues (indigo, green, red, amber) carry immediate operational meaning.

## Colors

The color system anchors on deep indigo (`#4F46E5` / `#3525CD` in light mode, `#C3C0FF` with `#4F46E5` container in dark mode) for active test controls, primary actions, and element-highlight overlays. Semantic status colors are reserved strictly for test execution states: success green for passed steps, failure red for failed assertions, and warning amber for skipped or flaky steps. Both light and dark modes are first-class citizens with contrast-verified surface and foreground pairs.

```yaml
colors:
  light:
    primary: "#3525CD"
    on-primary: "#FFFFFF"
    primary-container: "#4F46E5"
    on-primary-container: "#DAD7FF"
    secondary: "#58579B"
    on-secondary: "#FFFFFF"
    secondary-container: "#B6B4FF"
    on-secondary-container: "#454386"
    tertiary: "#7E3000"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A44100"
    on-tertiary-container: "#FFD2BE"
    error: "#BF0715"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000B"
    background: "#F8F9FF"
    on-background: "#0B1C30"
    surface: "#F8F9FF"
    surface-dim: "#CBDBF5"
    surface-bright: "#F8F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF4FF"
    surface-container: "#E5EEFF"
    surface-container-high: "#DCE9FF"
    surface-container-highest: "#D3E4FE"
    on-surface: "#0B1C30"
    surface-variant: "#E3E0F4"
    on-surface-variant: "#464555"
    outline: "#777587"
    outline-variant: "#C7C4D8"
    inverse-surface: "#213145"
    inverse-on-surface: "#EAF1FF"
    inverse-primary: "#C3C0FF"
    shadow: "#000000"
    scrim: "#000000"
    success: "#006E2D"
    on-success: "#FFFFFF"
    success-container: "#7FFC97"
    on-success-container: "#002109"
    warning: "#904D00"
    on-warning: "#FFFFFF"
    warning-container: "#FFDCC3"
    on-warning-container: "#2F1500"
  dark:
    primary: "#C3C0FF"
    on-primary: "#1D00A5"
    primary-container: "#4F46E5"
    on-primary-container: "#DAD7FF"
    secondary: "#C3C0FF"
    on-secondary: "#2A276A"
    secondary-container: "#413F82"
    on-secondary-container: "#B0AEF9"
    tertiary: "#FFB695"
    on-tertiary: "#571F00"
    tertiary-container: "#A44100"
    on-tertiary-container: "#FFD2BE"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000B"
    on-error-container: "#FFDAD6"
    background: "#031427"
    on-background: "#D3E4FE"
    surface: "#031427"
    surface-dim: "#031427"
    surface-bright: "#2A3A4F"
    surface-container-lowest: "#000F21"
    surface-container-low: "#0B1C30"
    surface-container: "#102034"
    surface-container-high: "#1B2B3F"
    surface-container-highest: "#26364A"
    on-surface: "#D3E4FE"
    surface-variant: "#464555"
    on-surface-variant: "#C7C4D8"
    outline: "#918FA1"
    outline-variant: "#464555"
    inverse-surface: "#D3E4FE"
    inverse-on-surface: "#213145"
    inverse-primary: "#4D44E3"
    shadow: "#000000"
    scrim: "#000000"
    success: "#62DF7D"
    on-success: "#003914"
    success-container: "#005320"
    on-success-container: "#7FFC97"
    warning: "#FFB77D"
    on-warning: "#4D2600"
    warning-container: "#6E3900"
    on-warning-container: "#FFDCC3"
```

## Typography

TestFlow uses **Inter** across all interface chrome, navigation, test titles, and controls for neutral, high-legibility clarity at compact desktop sizes. **Red Hat Mono** is paired for DOM selectors, step values, URLs, network endpoints, console output, and execution logs, ensuring clear distinction between `1`, `l`, and `I` as well as crisp tabular alignment for timestamps and counters.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

TestFlow uses a **Fluid 3-Pane IDE Workspace** designed for 1440×900 desktop viewports, anchored by a fixed 48px top bar and a 28px bottom status bar. Between them sits a collapsible 240px left navigation sidebar, a flexible center test case editor, and a 45%-width resizable right "Aside Browser" panel separated by a draggable 1px/4px resize handle. Spacing follows a compact 4px/8px grid to maximize visible test steps and browser preview real estate without crowding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **tonal surface steps and subtle 1px hairline borders** (`outline-variant`) rather than drop shadows. The app shell (`surface-container-low`) frames the primary editor (`surface`) and the embedded Aside Browser (`surface-container-lowest` in light mode, `surface-container` in dark mode), creating clear pane boundaries. Only floating popovers, dropdown menus, and the active element-highlight tooltip use a tight, low-opacity shadow.

## Shapes

Every interactive control, input, badge, and container adheres to a crisp **8px default corner radius**, with 4px (`sm`) for compact inline badges, step action pills, and keyboard shortcut hints, and full pill (`9999px`) for run status pills and user avatars.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  xl: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and immediate, matching developer expectations for an IDE-grade tool. Hover and active states respond within 100ms, while collapsible sidebars, bottom drawers, and device viewport transitions use smooth 200ms deceleration curves.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  pane-resize:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  drawer-toggle:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Direct, technical, and unambiguous. Use standard QA and Playwright terminology (`locator`, `assert`, `passed`, `failed`, `skipped`, `Staging`, `Production`).
- **Capitalization:** Title Case for navigation items, panel headers, and primary action buttons (`Run Selected`, `Add Step`); sentence case for descriptions, empty states, and log messages.
- **Button Labels:** Concise verb-first labels (`Run`, `Run Selected`, `Record`, `Add Step`).
- **Numbers & Timestamps:** Always use `tabular-nums` for elapsed time (`1.42s`), step durations (`142ms`), viewport dimensions (`1280 × 800`), and passed/failed/skipped counters.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
