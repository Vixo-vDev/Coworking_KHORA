---
name: KHORA Coworking Spaces
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#45464d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#ac3400'
  on-secondary: '#ffffff'
  secondary-container: '#fd6b36'
  on-secondary-container: '#5d1900'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#002114'
  on-tertiary-container: '#069669'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#ffdbd0'
  secondary-fixed-dim: '#ffb59d'
  on-secondary-fixed: '#390c00'
  on-secondary-fixed-variant: '#832600'
  tertiary-fixed: '#85f8c4'
  tertiary-fixed-dim: '#68dba9'
  on-tertiary-fixed: '#002114'
  on-tertiary-fixed-variant: '#005137'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 3rem
    fontWeight: '700'
    lineHeight: 3.5rem
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 2.25rem
    fontWeight: '600'
    lineHeight: 2.75rem
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.75rem
    fontWeight: '600'
    lineHeight: 2.25rem
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 1rem
    fontWeight: '600'
    lineHeight: 1.5rem
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: '400'
    lineHeight: 1.75rem
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.9375rem
    fontWeight: '400'
    lineHeight: 1.5rem
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.8125rem
    fontWeight: '400'
    lineHeight: 1.25rem
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.875rem
    fontWeight: '500'
    lineHeight: 1.25rem
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: 1rem
    letterSpacing: 0.04em
  metric-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: '700'
    lineHeight: 2.25rem
    letterSpacing: -0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style
The design system embodies the intersection of architectural discipline, Nordic serenity, and modern high-end workspace operations. Crafted for elite workspace operators, enterprise tenants, and discerning members, the interface establishes an atmosphere of quiet luxury, absolute clarity, and deliberate spatial rhythm.

The design movement combines **Minimalism** with **Architectural Modernism**:
- Uncluttered, generous whitespace reflecting physical interior volume and natural light.
- Restrained, authoritative structural foundations offset by warm earthen accents.
- Utilitarian precision balanced with tactile warmth, avoiding both sterile enterprise monotony and superficial consumer playfulness.

## Colors
The palette evokes tactile architectural elements: blackened steel, warm terracotta masonry, and biophilic moss greenery set against chalk-toned gallery surfaces.

- **Primary (`#0F172A` - Midnight Slate):** Anchor for high-emphasis typography, primary actions, and key brand anchors.
- **Secondary (`#C2410C` - Warm Terracotta):** Intentional accent applied to key calls to action, urgent notifications, VIP indicators, and selected desk allocations.
- **Tertiary (`#059669` - Calming Emerald):** Dedicated operational hue for active room occupancy, confirmed bookings, operational availability, and financial surplus.
- **Neutral (`#64748B` - Slate Neutral):** Structural mid-tones for secondary meta-labels, table borders, dividers, and inactive states.
- **Surfaces:** Canvas background uses warm porcelain (`#F8FAFC`), structural wrappers leverage soft off-white (`#F1F5F9`), and actionable modules sit on crisp white (`#FFFFFF`) with whisper-thin contour borders (`#E2E8F0`).

## Typography
Plus Jakarta Sans provides geometric balance paired with refined legibility across high-density operational tables and expansive executive dashboards. 

- Numeric values across revenue summaries, desk counters, and time durations should utilize tabular numerals (`tnum`) to maintain vertical column alignment.
- Overline labels and badge tags leverage `label-sm` with slight tracking expansion (`0.04em`) and uppercase transformation for clear architectural hierarchy.

## Layout & Spacing
The layout follows a fluid 12-column grid system paired with strict 8pt base modular spacing:
- **Desktop (≥ 1280px):** 12-column layout with 24px (`1.5rem`) gutters and 32px (`2rem`) outer margins. Supports persistent left-hand navigation alongside secondary contextual inspectors.
- **Tablet (768px - 1279px):** 8-column layout with 20px gutters and 24px outer margins; navigation collapses into a slim rail or drawer.
- **Mobile (< 768px):** 4-column layout with 16px gutters and 16px margins. Complex multi-step reservation flows transition into full-width stacked sheets.

## Elevation & Depth
Depth is articulated primarily through layered surfaces and low-contrast outlines rather than heavy drop shadows:
- **Base Canvas:** Flat porcelain layer (`#F8FAFC`).
- **Cards & Data Panels:** Surface level with crisp white background (`#FFFFFF`), reinforced with a hairline border (`1px solid #E2E8F0`) and an ambient, ultra-diffused shadow (`0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.04)`).
- **Hover & Interactive Lift:** Interactive cards elevate smoothly via `0 10px 15px -3px rgba(15, 23, 42, 0.06), 0 4px 6px -4px rgba(15, 23, 42, 0.03)` alongside a subtle border transition to `#CBD5E1`.
- **Modals & Flyout Drawers:** High-tier elevation using deep ambient falloff (`0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)`) overlaid on a blurred backdrop (`backdrop-blur-sm bg-slate-900/40`).

## Shapes
A roundedness value of 2 standardizes core components on soft, contemporary curves:
- **Base Components:** Inputs, buttons, and dropdowns utilize `0.5rem` (`rounded-md` / `rounded`).
- **Cards & Modal Containers:** Use `1rem` to `1.5rem` (`rounded-lg` and `rounded-xl`) to soften structural layouts and match modern architectural interior curves.
- **Pill Elements:** Status tags, active booking badges, and quick-filter chips utilize fully rounded pills (`9999px`) to create an immediate visual contrast against geometric data grids.

## Components

### Buttons
- **Primary:** Solid Midnight Slate (`#0F172A`) with pure white text, 8px corner radius, font-weight 600, with subtle hover brightening to `#1E293B`.
- **Terracotta Accent:** Solid Warm Terracotta (`#C2410C`) for key conversion actions (e.g., "Confirm Booking", "Upgrade Tier").
- **Secondary / Ghost:** White background, 1px border `#E2E8F0`, slate text (`#0F172A`), active state background `#F8FAFC`.

### Status Indicators & Chips
- Fully rounded pill badges (`padding: 4px 12px`, `font-size: 0.75rem`, `font-weight: 600`).
- **Occupied / Confirmed:** Soft emerald background (`#ECFDF5`), emerald text (`#047857`), 1px solid `#A7F3D0`.
- **Reserved / Action Needed:** Soft amber background (`#FFFBEB`), terracotta/amber text (`#B45309`), 1px solid `#FDE68A`.
- **Inactive / Maintenance:** Slate muted background (`#F1F5F9`), slate text (`#475569`).

### Interactive Calendar Time Slots
- Clean segmented horizontal or vertical blocks with 8px radius.
- Open slot: Transparent background, dashed border `#CBD5E1`, hover fill `#F8FAFC`.
- Selected slot: Solid Terracotta (`#C2410C`) or Midnight Slate (`#0F172A`) with inverted white typography.
- Occupied slot: `#F1F5F9` background, muted strikethrough text, non-interactive cursor.

### Stat Cards & Data Tables
- **Stat Cards:** Clean white surface, 16px padding, subtle 1px border, prominent `metric-lg` value typography, accompanied by compact percentage change pills in Tertiary Emerald or Terracotta.
- **Data Tables:** Borderless rows separated by 1px hairline dividers (`#F1F5F9`). Headers set in `label-sm` uppercase slate. Alternating hover states with subtle background tint (`#F8FAFC`).

### Role Switches & Segmented Controls
- Contained slate pill container (`#F1F5F9`) housing sliding white rounded chips with crisp shadow (`0 1px 2px rgba(0,0,0,0.06)`), signaling seamless context switching between Workspace Admin, Host, and Member views.