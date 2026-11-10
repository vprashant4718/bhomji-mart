---
name: Modern Organic Market
colors:
  surface: '#f8faf8'
  surface-dim: '#d8dad9'
  surface-bright: '#f8faf8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f2'
  surface-container: '#eceeec'
  surface-container-high: '#e6e9e7'
  surface-container-highest: '#e1e3e1'
  on-surface: '#191c1b'
  on-surface-variant: '#404941'
  inverse-surface: '#2e3130'
  inverse-on-surface: '#eff1ef'
  outline: '#717970'
  outline-variant: '#c0c9be'
  surface-tint: '#2e6a41'
  primary: '#003b1b'
  on-primary: '#ffffff'
  primary-container: '#14532d'
  on-primary-container: '#87c695'
  inverse-primary: '#96d5a3'
  secondary: '#006e2f'
  on-secondary: '#ffffff'
  secondary-container: '#6bff8f'
  on-secondary-container: '#007432'
  tertiary: '#003b1f'
  on-tertiary: '#ffffff'
  tertiary-container: '#00542e'
  on-tertiary-container: '#63cc8c'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b1f2be'
  primary-fixed-dim: '#96d5a3'
  on-primary-fixed: '#00210d'
  on-primary-fixed-variant: '#12512c'
  secondary-fixed: '#6bff8f'
  secondary-fixed-dim: '#4ae176'
  on-secondary-fixed: '#002109'
  on-secondary-fixed-variant: '#005321'
  tertiary-fixed: '#8ff8b4'
  tertiary-fixed-dim: '#73db9a'
  on-tertiary-fixed: '#00210f'
  on-tertiary-fixed-variant: '#00522d'
  background: '#f8faf8'
  on-background: '#191c1b'
  surface-variant: '#e1e3e1'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.03em
  price-display:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  gutter-mobile: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system embodies an organic-modern aesthetic tailored for an end-to-end grocery ecosystem: seamlessly spanning a consumer grocery store and a data-dense admin portal. The brand tone is trustworthy, crisp, and fresh—delivering the clarity of a boutique farmer’s market powered by contemporary logistics technology. 

The aesthetic is characterized by:
- Pure white product surfaces floating on gentle, warm-tinted neutral backgrounds.
- High-efficiency layouts that balance appetizing food presentation with precise operational metrics (e.g., weights, inventory counts, pack sizes).
- Restrained visual hierarchy where deep forest tones anchor structure, fresh botanical green signals energy, and purposeful semantic accents inform without clutter.
- Tactile, crisp micro-interactions with smooth transition physics that convey premium craft.

## Colors

The palette grounds itself in natural culinary cues, avoiding synthetic tones while preserving WCAG AA/AAA contrast ratios across dense interfaces.

- **Primary (`#14532D`)**: Deep Forest Green serves as the primary brand color, grounding key navigational bars, core interaction states, high-priority buttons, and active dashboard headers.
- **Secondary (`#22C55E`)**: Vibrant Leaf Green functions as the primary callout tone—used for promotional accents, cart additions, primary active indicator dots, and micro-delights.
- **Tertiary (`#86EFAC`)**: Soft Sprout Green is used for subtle pill backgrounds, highlighted row states, and selected filter chips.
- **Neutral Canvas (`#F4F6F4`)**: Warm Alabaster prevents visual fatigue, creating separation between the base canvas and white cards.
- **Surfaces**: Canvas relies on `#FFFFFF` for product cards, data tables, sheets, and popovers, enclosed by hairline dividers (`#E5E7EB`).
- **Typography**: Primary content uses deep charcoal `#111827`, while secondary weights, hints, and structural borders use muted slate `#6B7280`.
- **Status Semantics**:
  - Success / In-Stock: `#10B981` (paired with `#ECFDF5` background).
  - Warning / Low-Stock: `#F59E0B` (paired with `#FFFBEB` background).
  - Critical / Out of Stock / Cancelled: `#EF4444` (paired with `#FEF2F2` background).

## Typography

The type system blends the energetic geometry of Plus Jakarta Sans for branding, titles, numbers, and badges with the utilitarian legibility of Inter for continuous data reading, inventory descriptions, and administrative tables.

- **Numerics & Weights**: Pricing strings use `price-display` in tabular figures (`font-variant-numeric: tabular-nums`) to ensure vertical alignment across checkout lists and order dashboards.
- **Unit Metrics**: Sub-label weights (e.g., *approx. 500g*, *1.2 kg net*) utilize `body-sm` with slate gray styling, positioned immediately underneath product titles.
- **Badging**: `label-sm` is explicitly styled in uppercase or capitalized medium tracking to deliver high scanability in stock alerts and category badges.

## Layout & Spacing

The layout follows a fluid 12-column grid system for large displays and desktop administration screens, shifting to an 8-column layout on tablet devices, and a 4-column layout on mobile storefronts.

- **Horizontal Rhythm**: Desktop uses an outer margin of `margin` (2rem / 32px) and gutters of `gutter` (1.25rem / 20px). Mobile scales down to a tight `margin-mobile` (1rem / 16px) and `gutter-mobile` (0.75rem / 12px) to maximize screen area for item cards.
- **Product Card Grids**:
  - Desktop: 4 to 6 items per row (minimum card width 210px).
  - Tablet: 3 items per row.
  - Mobile: 2 items per row with edge-to-edge compact padding.
- **Admin Workspace Layout**: Persistent left-rail navigation (compact 64px collapsed, 240px expanded), pinned header filter bar with `space-md` gap spacing, and a responsive data-grid surface.

## Elevation & Depth

This system avoids heavy drop shadows, relying on layered neutral planes and diffused ambient illumination:

- **Level 0 (Flat Canvas)**: `#F4F6F4` baseline background.
- **Level 1 (Card Resting)**: Solid `#FFFFFF` fill bounded by a continuous 1px outline of `#E5E7EB`. Ambient shadow: `0 1px 3px 0 rgba(20, 83, 45, 0.04), 0 1px 2px -1px rgba(20, 83, 45, 0.04)`.
- **Level 2 (Hover / Floating Item)**: Used when hovering over catalog items or active filter pills. Shadow transitions to: `0 10px 15px -3px rgba(20, 83, 45, 0.07), 0 4px 6px -4px rgba(20, 83, 45, 0.04)` alongside a subtle border shift to `#D1D5DB`.
- **Level 3 (Sticky Headers / Drawers / Quick-Cart)**: Elevated persistent elements use `0 20px 25px -5px rgba(17, 24, 39, 0.08), 0 8px 10px -6px rgba(17, 24, 39, 0.04)`.
- **Modals / Dialogs**: Backed by a tinted translucent scrim (`rgba(17, 24, 39, 0.45)` with a 4px backdrop blur).

## Shapes

The roundedness token is set to `2` (Rounded: baseline elements feature 0.5rem (8px), container cards use 1rem (16px), and larger modals/drawers use 1.5rem (24px)). 

- **Inputs, Buttons, and Small Controls**: 0.5rem radius gives an accessible, structured feel.
- **Product & Dashboard Metric Cards**: 1rem radius creates a smooth silhouette suited to organic and culinary products.
- **Tags, Pills, and Steppers**: Fully rounded (`border-radius: 9999px`) to distinguish interactive filters and status indicators from content cards.

## Components

### Buttons
- **Primary**: Deep Forest Green (`#14532D`) background, white text, 0.5rem border radius, height 40px (desktop) / 44px (mobile touch). Hover state transitions to `#155E38`.
- **Secondary / Add to Cart**: Bordered button with 1.5px `#14532D` stroke, white background, `#14532D` label. On active selection, converts into an inline quantity stepper (`- [ qty ] +`).
- **Accent / Quick Action**: Fresh Lime Green (`#22C55E`) background with `#FFFFFF` or dark forest text for checkout triggers.

### Chips & Badges
- **Status Badges**: Light tinted semantic background with bold label text (e.g., In-Stock: `#ECFDF5` background with `#065F46` text; Low-Stock: `#FFFBEB` background with `#92400E` text).
- **Unit / Weight Badges**: Subtle light slate outline (`#E5E7EB`), white background, dark gray font (`#374151`), 4px vertical padding, 8px horizontal padding.
- **Filter Chips**: 9999px pill border. Active state adopts Forest Green fill with white text; inactive state uses white background with `#E5E7EB` border and slate text.

### Product Cards
- Contained white surface with subtle 1px border.
- Image container features 1:1 square ratio with soft neutral vignette (`#F9FAFB`) to ensure transparent packaging renders cleanly.
- Distinct vertical slot hierarchy: Product Image > Weight/Unit Metric > Title (2 lines max) > Price & Unit Price (e.g., "$4.99 ($0.99/100g)") > Add Button.

### Inputs & Search Bars
- Background `#FFFFFF` with 1px border (`#D1D5DB`). 
- Focus state reveals a clean 2px ring using Primary Forest Green (`#14532D`) with zero blur offset.
- Grocery search inputs feature an integrated category selector and barcode/camera quick-icon for inventory actions.

### Data Tables (Admin)
- Dense layout with row heights of 48px. 
- Zebra-free: purely segregated by 1px horizontal borders (`#F3F4F6`). 
- Hovering a row triggers a `#F9FAFB` wash and reveals contextual fast-actions (e.g., adjust stock level, print shelf tag).