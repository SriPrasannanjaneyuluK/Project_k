# Mobile Layout – Diagrammatic Representation

**Note:** The diagrams below describe the *intended* mobile layout. Previously, the **Third Floor** pages (Conference Room, Workstation 3) used inline `flexDirection: 'row'` with `flexWrap: 'nowrap'`, so on narrow screens the 3D canvas and right panel stayed side-by-side (two columns) instead of stacking. That is now fixed: at `max-width: 1024px` the main content uses a CSS class that switches to `flex-direction: column`, so the layout matches the diagram. HomePage’s right panel sections (Floor Plan | Staircase) also stack vertically at ≤1024px.

---

## 1. Desktop vs Mobile (HomePage)

```
DESKTOP (width > 1024px)
┌─────────────────────────────────────────────────────────────────────────┐
│  [Logo]  10D Office                    About    Contact Us               │
├──────────────────────────────────────────────┬──────────────────────────┤
│                                              │  Floor Plan Of Fire      │
│  [🔥 NO ACTIVE FIRE]                         │  Detected Location       │
│  ┌────────────────────────────────────────┐   │  ┌────────────────────┐  │
│  │                                        │   │  │   [2D floor plan]  │  │
│  │           3D MODEL (Canvas)            │   │  └────────────────────┘  │
│  │                                        │   │  Fire Staircase View      │
│  │                                        │   │  ┌────────────────────┐  │
│  │                                        │   │  │ [Staircase image]   │  │
│  └────────────────────────────────────────┘   │  └────────────────────┘  │
│  [↺ Return to Overview] [👁 Show All] [↻ Next] │                          │
├──────────────────────────────────────────────┴──────────────────────────┤
│  Fire Detected Floor Top View    │    Alternative View                   │
└─────────────────────────────────────────────────────────────────────────┘
     Model area (flex)                    Right panel (400px fixed)
```

```
MOBILE (width ≤ 1024px) – single column, vertical scroll
┌─────────────────────────────┐
│ [Logo]    10D Office     [☰] │  ← Hamburger menu (About, Contact Us)
├─────────────────────────────┤
│  [🔥 NO ACTIVE FIRE]        │  ← Tap opens slide-in panel from right
│  ┌───────────────────────┐ │
│  │                         │ │
│  │    3D MODEL (377px)     │ │  ← Fixed width, 550px height, centered
│  │                         │ │
│  └───────────────────────┘ │
│  [↺ Return] [👁 All] [↻ Next] │  ← Controls wrap at bottom
├─────────────────────────────┤
│  Floor Plan Of Fire Location │
│  ┌───────────────────────┐ │
│  │   [2D floor plan img]   │ │  ← Right panel content stacked below
│  └───────────────────────┘ │
│  Fire Staircase View        │
│  ┌───────────────────────┐ │
│  │  [Staircase image]      │ │
│  └───────────────────────┘ │
├─────────────────────────────┤
│  Fire Detected Floor Top View│  ← 70vh min-height
├─────────────────────────────┤
│  Alternative View           │  ← 30vh min-height
└─────────────────────────────┘
```

---

## 2. Mobile (≤ 767px) – full width

```
┌──────────────────────────────────┐
│ [Logo]    10D Office          [☰] │
├──────────────────────────────────┤
│  [🔥 NO ACTIVE FIRE]              │
│  ┌────────────────────────────┐  │
│  │                              │  │
│  │    3D MODEL (100% width)    │  │  70vh, min 400px
│  │                              │  │
│  └────────────────────────────┘  │
│  [↺ Return] [👁 All] [↻ Next]     │
├──────────────────────────────────┤
│  Floor Plan Of Fire Location     │
│  ┌────────────────────────────┐  │
│  │  [2D image]                 │  │  min-height 180px
│  └────────────────────────────┘  │
│  Fire Staircase View             │
│  ┌────────────────────────────┐  │
│  │  [Staircase image]           │  │
│  └────────────────────────────┘  │
├──────────────────────────────────┤
│  Top view / Alternative (stack)  │
└──────────────────────────────────┘
```

---

## 3. Fire info panel – overlay on mobile

```
Default (panel closed):              Panel open (tap status pill):
┌─────────────────────┐              ┌─────────────────────┐
│ [🔥 ACTIVE FIRE]     │   tap       │ [🔥 ACTIVE FIRE]  [✕]│
│ ┌─────────────────┐  │  ───────►   │ FIRE EMERGENCY INFO │
│ │                  │  │            │ ─────────────────── │
│ │   3D MODEL       │  │            │ FIRE LOCATION #1    │
│ │                  │  │            │ 3rd Floor – Conf..  │
│ └─────────────────┘  │            │ EVACUATION INFO     │
│                       │            │ ─────────────────── │
│                       │            │ [scrollable content] │
└─────────────────────┘              └─────────────────────┘
     Info panel off-screen (translateX(100%))   Slides in from right
```

---

## 4. Third Floor detail pages (Conference Room / WorkStation 3) – mobile

```
┌──────────────────────────────────┐
│ [Logo]  3rd Floor – Conference Room│  ← Title centered at ≤1024px
├──────────────────────────────────┤
│  ┌────────────────────────────┐  │
│  │   3D floor model (top view) │  │
│  └────────────────────────────┘  │
│  Fire status / info section      │
├──────────────────────────────────┤
│  Right panel (100% width)        │
│  ┌────────────────────────────┐  │
│  │  Floor plan / placeholder   │  │  min-height 180px (160px at ≤400px)
│  └────────────────────────────┘  │
│  ┌────────────────────────────┐  │
│  │  Staircase / placeholder    │  │
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

---

## 5. Breakpoint summary

```
  Desktop          Tablet / large phone      Phone              Small phone
  > 1024px             ≤ 1024px               ≤ 767px              ≤ 400px

  Side-by-side    Single column, 377px     Full width,          Full width,
  layout          blocks, hamburger        stacked sections     smaller fonts
                  + slide-over panel       vertical scroll      & padding
```

---

## 6. Stack order on mobile (top → bottom)

```
  ┌─────────────────────────────────────┐
  │ 1. Header (logo + title + ☰)         │
  ├─────────────────────────────────────┤
  │ 2. Fire status pill                  │
  ├─────────────────────────────────────┤
  │ 3. 3D model canvas                   │
  ├─────────────────────────────────────┤
  │ 4. Control buttons                   │
  ├─────────────────────────────────────┤
  │ 5. Floor plan section                │
  ├─────────────────────────────────────┤
  │ 6. Staircase section                 │
  ├─────────────────────────────────────┤
  │ 7. Fire Detected Top View (HomePage) │
  ├─────────────────────────────────────┤
  │ 8. Alternative View (HomePage)        │
  └─────────────────────────────────────┘
```
