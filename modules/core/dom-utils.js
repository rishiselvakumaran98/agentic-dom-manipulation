/**
 * Voyager Agent - DOM Utilities Module
 * Shared DOM manipulation helpers and selectors
 */

// =============================================================================
// DOM TARGETS CONFIGURATION
// =============================================================================

var DOM_TARGETS = {
    // Sidebar Container for Fields
    FIELDS_PANEL: '[class*="field-list-container"], .field-list, [class*="FieldList"], .data-pane',

    // Individual Draggable Fields
    FIELD_ITEMS: '[draggable="true"], .field, [class*="Field__field"], [class*="field-info"], .list-item',

    // The Encoding Shelves
    SHELF_CONTAINER: '[class*="encoding-shelf"], .shelf-pane, [class*="EncodingPane"]',
    SHELF_X: '[data-channel="x"], [class*="shelf-x"], [class*="x-shelf"]',
    SHELF_Y: '[data-channel="y"], [class*="shelf-y"], [class*="y-shelf"]',
    SHELF_ADVANCED: '[class*="shelf-group"]:not([data-channel="x"]):not([data-channel="y"]), [class*="encoding-shelf"]:nth-child(n+3)',

    // Main Visualization Area
    MAIN_VIEW: '[class*="specified-view"], .chart-wrapper, [class*="SpecifiedView"], [class*="vega-embed"], .vega-bindings, .full-view',

    // Peripheral Panels
    FILTER_PANEL: '[class*="filter-pane"], .dynamic-query-pane, [class*="FilterPane"], [class*="filter"]',
    RELATED_VIEWS: '[class*="related-views"], .suggestion-pane, [class*="RelatedViews"], [class*="Univariate"]',
    WILDCARD_SHELVES: '[class*="wildcard-shelf"], [class*="WildcardShelf"], [class*="wildcard"]',

    // Specific Chart Targets
    CHARTS: '.vega-embed, canvas, svg, [class*="view-manager"], .view-list-item',

    // Additional selectors
    DATA_PANE: '[class*="data-pane"], .data-pane, [class*="DataPane"]',
    ENCODING_PANE: '[class*="encoding-pane"], [class*="EncodingPane"]',
    MARK_SELECTOR: '[class*="mark-selector"], [class*="MarkSelector"]'
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Safe query selector that tries multiple selectors
 */
function safeQuery(selectorString) {
    const selectors = selectorString.split(',').map(s => s.trim());
    for (const selector of selectors) {
        try {
            const element = document.querySelector(selector);
            if (element) return element;
        } catch (e) {
            console.warn(`Invalid selector: ${selector}`);
        }
    }
    return null;
}

/**
 * Safe querySelectorAll that tries multiple selectors
 */
function safeQueryAll(selectorString) {
    const selectors = selectorString.split(',').map(s => s.trim());
    const allElements = [];

    for (const selector of selectors) {
        try {
            const elements = document.querySelectorAll(selector);
            allElements.push(...elements);
        } catch (e) {
            console.warn(`Invalid selector: ${selector}`);
        }
    }

    // Remove duplicates
    return Array.from(new Set(allElements));
}

/**
 * Creates a DOM element with attributes and content
 */
function createElement(tag, attributes = {}, content = '') {
    const element = document.createElement(tag);

    Object.keys(attributes).forEach(key => {
        if (key === 'className') {
            element.className = attributes[key];
        } else if (key === 'style' && typeof attributes[key] === 'object') {
            Object.assign(element.style, attributes[key]);
        } else if (key.startsWith('on') && typeof attributes[key] === 'function') {
            // Handle event listeners like onClick, onMouseOver, etc.
            const eventName = key.slice(2).toLowerCase(); // onClick -> click
            element.addEventListener(eventName, attributes[key]);
        } else {
            element.setAttribute(key, attributes[key]);
        }
    });

    if (content) {
        if (typeof content === 'string') {
            element.innerHTML = content;
        } else if (Array.isArray(content)) {
            content.forEach(child => element.appendChild(child));
        } else {
            element.appendChild(content);
        }
    }

    return element;
}

/**
 * Logging utility
 */
function agentLog(...args) {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`[Agent ${timestamp}]`, ...args);
}
