# Voyager Agent Control Panel

> 🧙 A Chrome Extension for demonstrating "Wizard of Oz" Agentic UI techniques on the Voyager data visualization interface.

## Overview

This extension injects an intelligent control panel into [Voyager](https://vega.github.io/voyager/) that demonstrates various cognitive offloading and progressive disclosure techniques for user interfaces.

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select this `voyager-agent-extension` folder
5. Navigate to [https://vega.github.io/voyager/](https://vega.github.io/voyager/)

## Features

### 🎭 Theatre Mode (Cognitive Offloading)
Blurs advanced/peripheral UI elements and highlights the core X/Y encoding shelves to reduce cognitive load for beginners.

### 📖 Progressive Disclosure
Hides advanced encoding shelves (Size, Color, Shape) initially, then reveals them with smooth animations when the user is ready.

### 🧲 Predictive Reordering (FLIP Animation)
Demonstrates smooth reordering of field items using the FLIP (First, Last, Invert, Play) animation technique.

### 👻 Ghost Previews
Creates an interactive canvas overlay that displays a skeleton chart with proximity-based scaling effects.

### 🔍 Contextual Expansion (Accordion)
Expands the filter panel while compressing other panels, with an injected contextual dialog.

### 🐛 Debug Tools
- **Log DOM Targets**: Outputs all detected DOM elements to console
- **Highlight All Targets**: Visually highlights all detected elements with color-coded labels

## File Structure

```
voyager-agent-extension/
├── manifest.json    # Chrome Extension manifest (v3)
├── content.js       # Main content script with DOM_TARGETS config
├── styles.css       # Styling for control panel and effects
├── icons/           # Extension icons (add your own)
└── README.md        # This file
```

## DOM Targets Configuration

The extension uses a centralized `DOM_TARGETS` configuration object to handle React's dynamic class names:

```javascript
const DOM_TARGETS = {
  FIELDS_PANEL: '[class*="field-list-container"], .field-list',
  FIELD_ITEMS: '[draggable="true"], .field',
  SHELF_X: '[data-channel="x"], [class*="shelf-x"]',
  SHELF_Y: '[data-channel="y"], [class*="shelf-y"]',
  // ... more targets
};
```

Update these selectors if the Voyager build version differs.

## Debug Access

The extension exposes its API globally for debugging:

```javascript
// In browser console
window.VoyagerAgent.toggleTheatreMode()
window.VoyagerAgent.runFlipAnimation('Origin')
window.VoyagerAgent.DOM_TARGETS
window.VoyagerAgent.AgentState
```

## Notes

- This is a "Wizard of Oz" prototype - the buttons trigger visual effects without backend logic
- The extension works on any page but is designed for Voyager's interface
- Icons are placeholder - replace with actual 16x16, 48x48, and 128x128 PNG files

## License

MIT
