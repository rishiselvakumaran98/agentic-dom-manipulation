# Voyager Agent Control Panel

> 🧙 A Chrome Extension for demonstrating "Wizard of Oz" Agentic UI techniques on the Voyager data visualization interface.

## Overview

This extension injects an intelligent control panel into [Voyager](https://vega.github.io/voyager/) that demonstrates various cognitive offloading and progressive disclosure techniques for user interfaces.

## DOM Manipulation Taxonomy

Based on the research framework, this extension implements the following DOM manipulation cases:

```
┌─────────────────────────────────────────────────────────────────┐
│ INSERT              │ MUTATE                │ RECOMPOSE         │
├─────────────────────┼───────────────────────┼───────────────────┤
│ ✓ Overlay tooltip   │ ✓ Highlight style     │ ✓ Reorder        │
│ ✓ Dynamic widget    │ ✓ Visibility change   │ ○ Grouping       │
│ ✓ Text autofill     │ ✓ Attention mask      │ ○ Layout         │
│ ✓ Chart assist btn  │ ✓ Representation      │                   │
└─────────────────────┴───────────────────────┴───────────────────┘
```

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select this `voyager-agent-extension` folder
5. Navigate to [https://vega.github.io/voyager/](https://vega.github.io/voyager/)

## Features

### 🎭 Theatre Mode (MUTATE: Attention Mask)
Blurs advanced/peripheral UI elements and highlights the core X/Y encoding shelves to reduce cognitive load for beginners.

### 🔦 Timed Spotlight - 5 Second Focus (MUTATE: Highlight Style)
Focus on specific UI elements (wildcards, encoding, fields, charts) for exactly 5 seconds with:
- Countdown timer display
- Dark overlay for attention focus
- Pulsing highlight animation
- Auto-dismiss after duration

### 💬 Field Tooltips (INSERT: Overlay Tooltip)
Enhanced hover explanations on data fields with:
- Type detection (quantitative, temporal, nominal, ordinal)
- Icon indicators for field types
- Comprehensive explanations for common fields
- Smart fallback for unknown fields

### 👻 Ghost Previews (MUTATE: Visibility Change)
Creates contextual spotlight effects when hovering over fields - related charts are highlighted while others are dimmed.

### 🧲 Field Reorder (RECOMPOSE: Reorder)
FLIP animation for predictive reordering:
- **Prioritize Unused**: Automatically moves unused fields to the top
- **Manual Reorder**: Move specific fields (Origin, Cylinders) to top
- Usage tracking to identify which fields are in encoding shelves

### 🎯 Chart Assist Buttons (INSERT: Dynamic Widget)
Small floating action buttons near each chart with:
- **💡 Interpret**: AI-powered interpretation and insights
- **✨ Polish**: Visual enhancements for the chart
- **🤖 Assist**: Contextual suggestions for improvements
- **📤 Export**: Save chart as SVG/PNG

### ✨ DOM Autofill (INSERT: Text Autofill)
AI-powered text completion for chart descriptions with ghost text suggestions.

### 🎓 Guided Tour
Step-by-step callout-based walkthrough of the Voyager interface.

## File Structure

```
voyager-agent-extension/
├── manifest.json           # Chrome Extension manifest (v3)
├── content.js              # Main orchestrator script
├── styles.css              # All styling for effects
├── icons/                  # Extension icons
├── modules/
│   ├── core/
│   │   ├── state.js        # Centralized state management
│   │   ├── dom-utils.js    # DOM selectors and helpers
│   │   └── ui-components.js # Reusable UI components
│   ├── mutate/
│   │   ├── field-reorder.js    # FLIP animation reordering
│   │   └── field-tooltips.js   # Hover tooltips
│   ├── overlay/
│   │   ├── ghost-preview.js    # Contextual spotlight
│   │   └── theatre-mode.js     # Theatre mode & timed spotlight
│   └── insertion/
│       ├── autofill.js         # Text autofill with AI
│       └── chart-assist.js     # Chart action buttons
└── README.md
```

## DOM Targets Configuration

The extension uses a centralized `DOM_TARGETS` configuration object to handle React's dynamic class names:

```javascript
const DOM_TARGETS = {
  FIELDS_PANEL: '[class*="field-list-container"], .field-list',
  FIELD_ITEMS: '[draggable="true"], .field',
  SHELF_X: '[data-channel="x"], [class*="shelf-x"]',
  SHELF_Y: '[data-channel="y"], [class*="shelf-y"]',
  WILDCARD_SHELVES: '[class*="wildcard-shelf"]',
  CHARTS: '.vega-embed, canvas, svg',
  // ... more targets
};
```

Update these selectors if the Voyager build version differs.

## Key User Requests Implemented

1. **Highlight/Theater mode for 5 seconds** ✅
   - `spotlightArea('wildcards')` - Focus on wildcards for 5s
   - `spotlightArea('encoding')` - Focus on encoding for 5s
   - Countdown timer display

2. **Reorder data fields to prioritize unused ones** ✅
   - `reorderFieldsByUsage()` - Moves unused fields to top
   - Usage tracking based on encoding shelves

3. **Add tooltips on data fields** ✅
   - Enhanced tooltips with type detection
   - Comprehensive explanations

4. **Insert small button near each chart** ✅
   - `injectChartAssistButtons()` - Adds action buttons
   - Interpret, Polish, Assist, Export actions

## Debug Access

The extension exposes its API globally for debugging:

```javascript
// In browser console
window.VoyagerAgent.toggleTheatreMode()
window.VoyagerAgent.spotlightArea('wildcards')
window.VoyagerAgent.reorderFieldsByUsage()
window.VoyagerAgent.injectChartAssistButtons()
window.VoyagerAgent.DOM_TARGETS
window.VoyagerAgent.AgentState
```

## Notes

- This is a "Wizard of Oz" prototype - the buttons trigger visual effects without backend logic
- The extension works on any page but is designed for Voyager's interface
- Icons are placeholder - replace with actual 16x16, 48x48, and 128x128 PNG files

## License

MIT
