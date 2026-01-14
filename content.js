/**
 * Voyager Agent Control Panel - Content Script
 * Implements "Wizard of Oz" Agentic UI Techniques for Voyager Data Visualization
 * 
 * This script injects an intelligent control panel that demonstrates various
 * cognitive offloading and progressive disclosure techniques.
 */

// =============================================================================
// DOM TARGETS CONFIGURATION
// =============================================================================
// Since Voyager is a React application, class names may be hashed or dynamic.
// Update these selectors if the specific Voyager build version differs.

const DOM_TARGETS = {
    // Sidebar Container for Fields
    FIELDS_PANEL: '[class*="field-list-container"], .field-list, [class*="FieldList"], .data-pane',

    // Individual Draggable Fields (The "Magnet" targets)
    FIELD_ITEMS: '[draggable="true"], .field, [class*="Field__field"], [class*="field-info"], .list-item',

    // The Encoding Shelves (where we drop fields)
    SHELF_CONTAINER: '[class*="encoding-shelf"], .shelf-pane, [class*="EncodingPane"]',
    SHELF_X: '[data-channel="x"], [class*="shelf-x"], [class*="x-shelf"]',
    SHELF_Y: '[data-channel="y"], [class*="shelf-y"], [class*="y-shelf"]',
    SHELF_ADVANCED: '[class*="shelf-group"]:not([data-channel="x"]):not([data-channel="y"]), [class*="encoding-shelf"]:nth-child(n+3)',

    // Main Visualization Area
    MAIN_VIEW: '[class*="specified-view"], .chart-wrapper, [class*="SpecifiedView"], [class*="vega-embed"], .vega-bindings, .full-view',

    // Peripheral Panels
    FILTER_PANEL: '[class*="filter-pane"], .dynamic-query-pane, [class*="FilterPane"], [class*="filter"]',
    // Specific fix: Separate charts from related views to avoid blurring them if desired
    RELATED_VIEWS: '[class*="related-views"], .suggestion-pane, [class*="RelatedViews"], [class*="Univariate"]',
    WILDCARD_SHELVES: '[class*="wildcard-shelf"], [class*="WildcardShelf"], [class*="wildcard"]',

    // Specific Chart Targets (for Theatre Mode spotlighting)
    CHARTS: '.vega-embed, canvas, svg, [class*="view-manager"], .view-list-item',

    // Additional Voyager-specific selectors
    DATA_PANE: '[class*="data-pane"], .data-pane, [class*="DataPane"]',
    ENCODING_PANE: '[class*="encoding-pane"], [class*="EncodingPane"]',
    MARK_SELECTOR: '[class*="mark-selector"], [class*="MarkSelector"]'
};

// =============================================================================
// STATE MANAGEMENT
// =============================================================================

const AgentState = {
    theatreModeActive: false,
    simpleViewActive: false,
    ghostModeActive: false,
    filterFocusActive: false,
    ghostCanvas: null,
    animationFrame: null,
    lastHoverWasField: false,
    apiKeyConfigured: false,
    autofillInstances: new Map() // chartId -> {textarea, context}
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Safe query selector that tries multiple selectors
 * @param {string} selectorString - Comma-separated selectors
 * @returns {Element|null}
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
 * Safe query selector all that tries multiple selectors
 * @param {string} selectorString - Comma-separated selectors
 * @returns {Element[]}
 */
function safeQueryAll(selectorString) {
    const selectors = selectorString.split(',').map(s => s.trim());
    const elements = new Set();

    for (const selector of selectors) {
        try {
            const found = document.querySelectorAll(selector);
            found.forEach(el => elements.add(el));
        } catch (e) {
            console.warn(`Invalid selector: ${selector}`);
        }
    }

    return Array.from(elements);
}

/**
 * Creates a DOM element with specified attributes and content
 * @param {string} tag - HTML tag name
 * @param {Object} attrs - Attributes object
 * @param {string|Element|Element[]} content - Content to append
 * @returns {Element}
 */
function createElement(tag, attrs = {}, content = null) {
    const el = document.createElement(tag);

    for (const [key, value] of Object.entries(attrs)) {
        if (key === 'className') {
            el.className = value;
        } else if (key === 'style' && typeof value === 'object') {
            Object.assign(el.style, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            el.addEventListener(key.slice(2).toLowerCase(), value);
        } else {
            el.setAttribute(key, value);
        }
    }

    if (content) {
        if (typeof content === 'string') {
            el.innerHTML = content;
        } else if (Array.isArray(content)) {
            content.forEach(child => el.appendChild(child));
        } else {
            el.appendChild(content);
        }
    }

    return el;
}

/**
 * Log with timestamp for debugging
 * @param {string} message 
 * @param {any} data 
 */
function agentLog(message, data = null) {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    console.log(`[Agent ${timestamp}] ${message}`, data || '');
}

// =============================================================================
// MODULE A: THE "WIZARD OF OZ" SIDEBAR
// =============================================================================

/**
 * Creates the floating control panel and appends it to document.body
 */
function createControlPanel() {
    // Remove existing panel if present
    const existing = document.getElementById('agent-control-panel');
    if (existing) existing.remove();

    const panel = createElement('div', {
        id: 'agent-control-panel',
        className: 'agent-control-panel'
    });

    // Header
    const header = createElement('div', { className: 'agent-panel-header' }, `
    <span class="agent-panel-icon">🧙</span>
    <span class="agent-panel-title">Agent Control</span>
    <button class="agent-panel-minimize" title="Minimize">−</button>
  `);

    // Content container
    const content = createElement('div', { className: 'agent-panel-content' });

    // Section: Theatre Mode (Cognitive Offloading)
    const theatreSection = createSection('🎭 Theatre Mode', [
        createButton('Beginner Mode', 'agent-btn-primary', toggleTheatreMode),
    ], 'Spotlight charts and hide advanced controls');

    // Section: Progressive Disclosure
    const disclosureSection = createSection('📖 Progressive Disclosure', [
        createButton('Reset to Simple', 'agent-btn-secondary', resetToSimple),
        createButton('Simulate Field Drop', 'agent-btn-primary', simulateFieldDrop),
    ], 'Animate reveal of advanced shelves');

    // Section: Predictive Reorder (FLIP)
    const reorderSection = createSection('🧲 Predictive Reorder', [
        createButton('Reorder "Origin" to Top', 'agent-btn-primary', () => runFlipAnimation('Origin')),
        createButton('Reorder "Cylinders" to Top', 'agent-btn-secondary', () => runFlipAnimation('Cylinders')),
    ], 'FLIP animation for field reordering');

    // Section: Ghost Previews
    const ghostSection = createSection('👻 Ghost Previews', [
        createButton('Toggle Ghost Mode', 'agent-btn-primary', toggleGhostMode),
    ], 'Canvas overlay with skeleton charts');

    // Section: Contextual Expansion
    const expandSection = createSection('🔍 Contextual Expansion', [
        createButton('Focus Filter Panel', 'agent-btn-primary', focusFilterPanel),
        createButton('Reset Panels', 'agent-btn-secondary', resetPanels),
    ], 'Accordion-style panel focus');

    // Section: DOM Autofill (Text Prediction)
    const autofillSection = createSection('✨ DOM Autofill', [
        createButton('Enable for All Charts', 'agent-btn-primary', injectAutofillForAllCharts),
        createButton('⚙️ AI Settings', 'agent-btn-secondary', openAISettings),
    ], 'AI-powered text completion');

    // Section: Debug Info
    const debugSection = createSection('🐛 Debug', [
        createButton('Log DOM Targets', 'agent-btn-ghost', logDOMTargets),
        createButton('Highlight All Targets', 'agent-btn-ghost', highlightAllTargets),
    ], 'Inspect detected elements');

    // Append all sections
    content.appendChild(theatreSection);
    content.appendChild(disclosureSection);
    content.appendChild(reorderSection);
    content.appendChild(ghostSection);
    content.appendChild(expandSection);
    content.appendChild(autofillSection);
    content.appendChild(debugSection);

    panel.appendChild(header);
    panel.appendChild(content);
    document.body.appendChild(panel);

    // Add minimize functionality
    const minimizeBtn = header.querySelector('.agent-panel-minimize');
    minimizeBtn.addEventListener('click', () => {
        panel.classList.toggle('agent-panel-minimized');
        minimizeBtn.textContent = panel.classList.contains('agent-panel-minimized') ? '+' : '−';
    });

    // Make panel draggable
    makeDraggable(panel, header);

    agentLog('Control panel created');
}

/**
 * Creates a section with title, description, and buttons
 */
function createSection(title, buttons, description = '') {
    const section = createElement('div', { className: 'agent-section' });

    const titleEl = createElement('div', { className: 'agent-section-title' }, title);
    section.appendChild(titleEl);

    if (description) {
        const descEl = createElement('div', { className: 'agent-section-desc' }, description);
        section.appendChild(descEl);
    }

    const btnContainer = createElement('div', { className: 'agent-btn-group' });
    buttons.forEach(btn => btnContainer.appendChild(btn));
    section.appendChild(btnContainer);

    return section;
}

/**
 * Creates a styled button
 */
function createButton(text, className, onClick) {
    return createElement('button', {
        className: `agent-btn ${className}`,
        onClick: onClick
    }, text);
}

/**
 * Makes an element draggable by its handle
 */
function makeDraggable(element, handle) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    handle.style.cursor = 'move';
    handle.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
        if (e.target.classList.contains('agent-panel-minimize')) return;
        e.preventDefault();
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e.preventDefault();
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        element.style.top = (element.offsetTop - pos2) + 'px';
        element.style.right = 'auto';
        element.style.left = (element.offsetLeft - pos1) + 'px';
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

// =============================================================================
// MODULE B: "THEATRE MODE" (COGNITIVE OFFLOADING)
// =============================================================================

/**
 * Toggles beginner/theatre mode - blurs advanced features, highlights charts
 */
function toggleTheatreMode() {
    AgentState.theatreModeActive = !AgentState.theatreModeActive;

    if (AgentState.theatreModeActive) {
        agentLog('Enabling Theatre Mode');

        // Blur peripheral/advanced elements, BUT NOT charts
        const toBlur = [
            ...safeQueryAll(DOM_TARGETS.WILDCARD_SHELVES),
            ...safeQueryAll(DOM_TARGETS.SHELF_ADVANCED),
            ...safeQueryAll(DOM_TARGETS.FILTER_PANEL)
        ];

        toBlur.forEach(el => {
            el.classList.add('agent-blur');
            agentLog('Blurred element', el);
        });

        // Highlight core charts and fields
        // We explicitly target charts here to ensure they remain focused
        const charts = safeQueryAll(DOM_TARGETS.CHARTS);
        const coreShelves = [
            ...safeQueryAll(DOM_TARGETS.SHELF_X),
            ...safeQueryAll(DOM_TARGETS.SHELF_Y),
            ...safeQueryAll(DOM_TARGETS.FIELDS_PANEL),
            ...charts
        ];

        coreShelves.forEach(el => {
            // Don't apply highlight style to everything, just ensure they are not blurred 
            // and maybe give them a subtle 'focused' class if needed
            if (!el.classList.contains('agent-blur')) {
                el.classList.add('agent-spotlight');
            }
        });

        // Add a dark overlay to the body to emphasize the spotlight
        document.body.classList.add('agent-mode-active');

        updateButtonText('Beginner Mode', '✓ Beginner Mode ON');
    } else {
        agentLog('Disabling Theatre Mode');

        // Remove all agent classes
        document.querySelectorAll('.agent-blur').forEach(el => el.classList.remove('agent-blur'));
        document.querySelectorAll('.agent-spotlight').forEach(el => el.classList.remove('agent-spotlight'));
        document.body.classList.remove('agent-mode-active');

        updateButtonText('✓ Beginner Mode ON', 'Beginner Mode');
    }
}

/**
 * Updates button text by searching for buttons with matching text
 */
function updateButtonText(oldText, newText) {
    const buttons = document.querySelectorAll('.agent-btn');
    buttons.forEach(btn => {
        if (btn.textContent === oldText) {
            btn.textContent = newText;
        }
    });
}

// =============================================================================
// MODULE C: PROGRESSIVE DISCLOSURE (DOM INJECTION)
// =============================================================================

/**
 * Resets view to simple mode - hides advanced shelves
 */
function resetToSimple() {
    AgentState.simpleViewActive = true;
    agentLog('Resetting to Simple View');
    showToast('Simplified Interface: Hidden advanced shelves');

    const advancedShelves = safeQueryAll(DOM_TARGETS.SHELF_ADVANCED);

    advancedShelves.forEach(el => {
        // Store original height
        if (!el.dataset.originalHeight) {
            el.dataset.originalHeight = el.offsetHeight + 'px';
        }

        el.classList.add('agent-collapsed');
    });

    // Also collapse wildcard shelves
    const wildcards = safeQueryAll(DOM_TARGETS.WILDCARD_SHELVES);
    wildcards.forEach(el => {
        if (!el.dataset.originalHeight) {
            el.dataset.originalHeight = el.offsetHeight + 'px';
        }
        el.classList.add('agent-collapsed');
    });

    updateButtonText('Reset to Simple', '✓ Simple View');
}

/**
 * Simulates a field drop - reveals advanced shelves with animation
 */
function simulateFieldDrop() {
    agentLog('Simulating Field Drop - Revealing Advanced Shelves');

    // Create a visual indicator
    const indicator = createElement('div', {
        className: 'agent-drop-indicator'
    }, '🎯 Field dropped! Revealing advanced options...');

    document.body.appendChild(indicator);

    // Trigger animation
    requestAnimationFrame(() => {
        indicator.classList.add('agent-drop-indicator-active');
    });

    // Reveal collapsed elements with staggered animation
    const collapsed = document.querySelectorAll('.agent-collapsed');
    collapsed.forEach((el, index) => {
        setTimeout(() => {
            el.classList.remove('agent-collapsed');
            el.classList.add('agent-revealed');

            // Clean up revealed class after animation
            setTimeout(() => el.classList.remove('agent-revealed'), 600);
        }, index * 150);
    });

    // Remove indicator after animation
    setTimeout(() => {
        indicator.classList.remove('agent-drop-indicator-active');
        setTimeout(() => indicator.remove(), 300);
    }, 1500);

    AgentState.simpleViewActive = false;
    updateButtonText('✓ Simple View', 'Reset to Simple');
}

// =============================================================================
// MODULE D: PREDICTIVE REORDERING (FLIP ANIMATION)
// =============================================================================

/**
 * Runs FLIP animation to reorder a field item to the top
 * @param {string} fieldName - Text content to match (e.g., "Origin")
 */
function runFlipAnimation(fieldName) {
    agentLog(`Running FLIP animation for "${fieldName}"`);

    const fieldItems = safeQueryAll(DOM_TARGETS.FIELD_ITEMS);

    if (fieldItems.length === 0) {
        agentLog('No field items found!');
        showToast('❌ Error: No fields found. Are you on the Voyager page?');
        return;
    }

    // Find the target field with lenient matching
    let targetField = null;
    let targetIndex = -1;
    const normalizedSearch = fieldName.toLowerCase().trim();

    for (let i = 0; i < fieldItems.length; i++) {
        const text = (fieldItems[i].textContent || '').toLowerCase();
        if (text.includes(normalizedSearch)) {
            targetField = fieldItems[i];
            targetIndex = i;
            break;
        }
    }

    // If not found by name, use the 5th item as fallback
    if (!targetField && fieldItems.length > 4) {
        targetField = fieldItems[4];
        targetIndex = 4;
        agentLog(`"${fieldName}" not found, using 5th field as fallback`);
        showToast(`"${fieldName}" not found, moving placeholder field instead`);
    }

    if (!targetField) {
        showToast(`❌ Could not find field containing "${fieldName}"`);
        return;
    }

    if (targetIndex === 0) {
        showToast(`"${targetField.textContent.trim()}" is already at the top!`);
        return;
    }

    const parent = targetField.parentNode;
    if (!parent) {
        showToast('Cannot determine parent container');
        return;
    }

    // Get all siblings that are field items within this parent to animate properly
    // Sometimes items are wrapped in <div>s, so we check the parent structure
    const siblings = Array.from(parent.children);

    performFLIP(siblings, targetField);
}

/**
 * Performs the FLIP animation on a generic list of elements
 */
function performFLIP(items, targetItem) {
    // FIRST: Record initial positions
    const firstPositions = new Map();
    items.forEach(item => {
        firstPositions.set(item, item.getBoundingClientRect());
    });

    agentLog('FLIP - First positions recorded', firstPositions.size);

    // LAST: Move target to top
    const parent = targetItem.parentNode;
    parent.prepend(targetItem);

    // Record final positions
    const lastPositions = new Map();
    items.forEach(item => {
        lastPositions.set(item, item.getBoundingClientRect());
    });

    agentLog('FLIP - Last positions recorded');

    // INVERT: Calculate deltas and apply inverse transforms
    items.forEach(item => {
        const first = firstPositions.get(item);
        const last = lastPositions.get(item);

        if (first && last) {
            const deltaY = first.top - last.top;
            const deltaX = first.left - last.left;

            if (deltaY !== 0 || deltaX !== 0) {
                item.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
                item.style.transition = 'none'; // Instant move back
            }
        }
    });

    // Force reflow
    void targetItem.offsetHeight;

    // PLAY: Animate to final position
    requestAnimationFrame(() => {
        items.forEach(item => {
            // Clean up transform to let CSS transition take over
            item.style.transform = '';
            item.classList.add('agent-flip-animate');
        });

        // Highlight the moved item
        targetItem.classList.add('agent-flip-highlight');

        // Cleanup after animation
        setTimeout(() => {
            items.forEach(item => {
                item.classList.remove('agent-flip-animate');
            });
            targetItem.classList.remove('agent-flip-highlight');
        }, 700);
    });

    agentLog('FLIP animation completed');
    showToast(`Moved "${targetItem.innerText.split('\n')[0].trim()}" to top`);
}

// =============================================================================
// MODULE E: "GHOST" PREVIEWS -> CONTEXTUAL SPOTLIGHT
// =============================================================================

/**
 * Toggles ghost preview mode (Contextual Spotlight)
 */
function toggleGhostMode() {
    AgentState.ghostModeActive = !AgentState.ghostModeActive;

    if (AgentState.ghostModeActive) {
        updateButtonText('Toggle Ghost Mode', '✓ Ghost Mode ON');

        // Show a valid toast instruction
        showToast('👻 Ghost Mode: Hover over fields to spotlight related charts!');

        // Add global listener for delegation
        document.body.addEventListener('mousemove', handleGlobalMouseMove);

    } else {
        updateButtonText('✓ Ghost Mode ON', 'Toggle Ghost Mode');

        // Cleanup: Remove all spotlight/blur effects
        resetSpotlights();

        document.body.removeEventListener('mousemove', handleGlobalMouseMove);
    }
}

/**
 * Global mouse move handler for event delegation
 */
function handleGlobalMouseMove(e) {
    if (!AgentState.ghostModeActive) return;

    // Check if we are hovering over a field item
    const fieldItem = findClosestFieldItem(e.target);

    if (fieldItem) {
        const fieldName = fieldItem.textContent.trim();

        // Optimization: Don't re-run if we're still on the same field
        if (AgentState.lastHoveredField === fieldName) return;

        AgentState.lastHoveredField = fieldName;
        agentLog('Field hover detected:', fieldName);

        handleFieldHover(fieldName);
    } else {
        // If we leave a field, reset the view
        if (AgentState.lastHoveredField) {
            AgentState.lastHoveredField = null;
            resetSpotlights();
        }
    }
}

/**
 * Helper to find closest field item by trying each selector
 */
function findClosestFieldItem(element) {
    const selectors = DOM_TARGETS.FIELD_ITEMS.split(',').map(s => s.trim());

    for (const selector of selectors) {
        try {
            const match = element.closest(selector);
            if (match) return match;
        } catch (e) {
            // Invalid selector, skip
        }
    }

    return null;
}

/**
 * Highlights charts that contain the field name, blurs others
 */
function handleFieldHover(fieldName) {
    // VERY BROAD search - look for any sizeable container
    // Start with known patterns, then fallback to heuristics
    let potentialCharts = [
        ...document.querySelectorAll('.view-list-item'),
        ...document.querySelectorAll('.vega-embed'),
        ...document.querySelectorAll('[class*="view"]'),
        ...document.querySelectorAll('[class*="chart"]'),
        ...document.querySelectorAll('svg'),
        ...document.querySelectorAll('canvas')
    ];

    // If still nothing, just grab all divs in the main area and filter by size
    if (potentialCharts.length === 0) {
        agentLog('⚠️ No charts found with known selectors, scanning all divs...');
        const allDivs = document.querySelectorAll('div');
        potentialCharts = Array.from(allDivs).filter(el => {
            const rect = el.getBoundingClientRect();
            return rect.width > 150 && rect.height > 150;
        });
    }

    // Get unique parent containers (avoid duplicates from svg/canvas children)
    const uniqueContainers = new Set();
    potentialCharts.forEach(el => {
        // Walk up to find the card-like container
        let container = el;
        for (let i = 0; i < 5; i++) {
            if (container.parentElement) {
                const parent = container.parentElement;
                const rect = parent.getBoundingClientRect();
                // If parent seems like a reasonable card size, use it
                if (rect.width > 150 && rect.height > 150 && rect.width < 800) {
                    container = parent;
                } else {
                    break;
                }
            }
        }
        uniqueContainers.add(container);
    });

    const chartsToHighlight = [];
    const chartsToBlur = [];

    // Normalize for matching
    const search = fieldName.toLowerCase().trim();

    agentLog(`Scanning ${uniqueContainers.size} potential chart containers for "${search}"`);

    let debugLogCount = 0;

    // 2. Classify charts
    uniqueContainers.forEach(el => {
        // Get all text within this container
        const containerText = (el.innerText || el.textContent || "").toLowerCase();

        // Debug first few elements
        if (debugLogCount < 3) {
            agentLog(`Chart candidate: "${containerText.substring(0, 50)}..." contains "${search}"? ${containerText.includes(search)}`);
            debugLogCount++;
        }

        if (containerText.includes(search)) {
            chartsToHighlight.push(el);
        } else {
            chartsToBlur.push(el);
        }
    });

    if (chartsToHighlight.length === 0) {
        agentLog(`⚠️ No charts matched "${fieldName}". Try hovering the "Log DOM Targets" debug button first.`);
        return;
    }

    // 3. Apply Effects
    document.body.classList.add('agent-mode-active');

    // Highlight
    chartsToHighlight.forEach(el => {
        el.classList.remove('agent-blur');
        el.classList.add('agent-spotlight');
        el.classList.add('agent-highlight');
    });

    // Blur
    chartsToBlur.forEach(el => {
        el.classList.remove('agent-spotlight');
        el.classList.remove('agent-highlight');
        el.classList.add('agent-blur');
    });

    agentLog(`✅ Spotlighting ${chartsToHighlight.length} of ${uniqueContainers.size} charts for "${fieldName}"`);
}

/**
 * Resets all spotlight/blur effects
 */
function resetSpotlights() {
    document.body.classList.remove('agent-mode-active');

    const allCharts = safeQueryAll(DOM_TARGETS.CHARTS);
    allCharts.forEach(el => {
        // Handle both the direct target and potential wrappers we highlighted
        const container = el.closest('.view-list-item') || el.closest('.vega-embed') || el;

        container.classList.remove('agent-spotlight');
        container.classList.remove('agent-highlight');
        container.classList.remove('agent-blur');
    });
}

// REMOVED: createGhostCanvas, deleteGhostCanvas, etc. 
// We no longer use the canvas overlay for this module.
function createGhostCanvas() { /* No-op compatibility */ }
function removeGhostCanvas() { /* No-op compatibility */ }


// =============================================================================
// MODULE F: CONTEXTUAL EXPANSION (ACCORDION)
// =============================================================================

/**
 * Focuses on the filter panel with accordion animation
 */
function focusFilterPanel() {
    AgentState.filterFocusActive = !AgentState.filterFocusActive;

    if (AgentState.filterFocusActive) {
        agentLog('Focusing Filter Panel');

        // Expand filter panel
        const filterPanel = safeQuery(DOM_TARGETS.FILTER_PANEL);
        if (filterPanel) {
            filterPanel.classList.add('agent-expand');

            // Inject dialog
            if (!filterPanel.querySelector('.agent-dialog')) {
                const dialog = createElement('div', {
                    className: 'agent-dialog'
                }, `
          <div class="agent-dialog-icon">🎯</div>
          <div class="agent-dialog-text">I've isolated this range for you.</div>
          <button class="agent-dialog-close">×</button>
        `);

                filterPanel.insertBefore(dialog, filterPanel.firstChild);

                // Add close handler
                dialog.querySelector('.agent-dialog-close').addEventListener('click', () => {
                    dialog.classList.add('agent-dialog-hiding');
                    setTimeout(() => dialog.remove(), 300);
                });

                // Animate in
                requestAnimationFrame(() => dialog.classList.add('agent-dialog-visible'));
            }
        }

        // Compress related views
        const relatedViews = safeQuery(DOM_TARGETS.RELATED_VIEWS);
        if (relatedViews) {
            relatedViews.classList.add('agent-compress');
        }

        updateButtonText('Focus Filter Panel', '✓ Filter Focused');
    } else {
        resetPanels();
    }
}

/**
 * Resets all panel expansions/compressions
 */
function resetPanels() {
    agentLog('Resetting all panels');

    // Remove expansion classes
    document.querySelectorAll('.agent-expand').forEach(el => {
        el.classList.remove('agent-expand');
    });

    document.querySelectorAll('.agent-compress').forEach(el => {
        el.classList.remove('agent-compress');
    });

    // Remove dialogs
    document.querySelectorAll('.agent-dialog').forEach(el => {
        el.classList.add('agent-dialog-hiding');
        setTimeout(() => el.remove(), 300);
    });

    AgentState.filterFocusActive = false;
    updateButtonText('✓ Filter Focused', 'Focus Filter Panel');
}

// =============================================================================
// MODULE G: DOM AUTOFILL (TEXT PREDICTION)
// =============================================================================

/**
 * Suggestion patterns for text completion
 */
const SUGGESTION_PATTERNS = {
    'the chart shows': ' a strong positive correlation between the variables.',
    'this visualization': ' reveals interesting patterns in the data distribution.',
    'we can see': ' that the majority of data points cluster around the median.',
    'the data': ' suggests a clear trend over the observed time period.',
    'cylinders': ' and horsepower show a strong positive relationship.',
    'year': ' appears to have a significant impact on fuel efficiency.',
    'origin': ' is a key factor in determining vehicle characteristics.',
    'based on': ' this analysis, we can conclude that multiple factors interact.',
    'the trend': ' indicates an upward trajectory in recent years.',
    'correlation': ' between these variables is statistically significant.'
};

/**
 * Injects the autofill input textarea with ghost overlay
 */
function injectAutofillInput() {
    agentLog('Injecting DOM Autofill Input');

    // Check if already injected
    if (document.getElementById('agent-interpretation-box')) {
        showToast('Autofill input already active!');
        return;
    }

    // Find the main view container
    const mainView = safeQuery(DOM_TARGETS.MAIN_VIEW) || safeQuery(DOM_TARGETS.RELATED_VIEWS);

    if (!mainView) {
        showToast('❌ Could not find suitable container for input');
        return;
    }

    // Create wrapper container
    const wrapper = createElement('div', {
        id: 'agent-autofill-wrapper',
        className: 'agent-autofill-wrapper'
    });

    // Create textarea
    const textarea = createElement('textarea', {
        id: 'agent-interpretation-box',
        className: 'agent-interpretation-box',
        placeholder: 'Type "The chart shows..." and press Tab to autocomplete...'
    });

    // Create ghost overlay for suggestions
    const ghostOverlay = createElement('div', {
        id: 'agent-ghost-text',
        className: 'agent-ghost-text'
    });

    wrapper.appendChild(textarea);
    wrapper.appendChild(ghostOverlay);

    // Inject at the bottom of main view
    mainView.appendChild(wrapper);

    // Add event listeners
    textarea.addEventListener('input', handleAutofillInput);
    textarea.addEventListener('keydown', handleAutofillKeydown);

    // Simulate typing demo
    simulateTypingDemo(textarea);

    showToast('✨ Autofill input injected! Try typing "The chart shows..."');
    updateButtonText('Inject Input & Simulate Typing', '✓ Autofill Active');
}

/**
 * Handles input changes and updates ghost text suggestion
 */
function handleAutofillInput(e) {
    const textarea = e.target;
    const ghostOverlay = document.getElementById('agent-ghost-text');

    if (!ghostOverlay) return;

    const currentText = textarea.value.toLowerCase();
    const userTypedText = textarea.value; // Preserve case
    let completionSuffix = '';

    // Find matching suggestion pattern
    for (const [prefix, suffix] of Object.entries(SUGGESTION_PATTERNS)) {
        if (currentText.endsWith(prefix)) {
            completionSuffix = suffix;
            break;
        }
    }

    if (completionSuffix) {
        // CRITICAL FIX: Render typed text as transparent, completion as grey
        const invisiblePart = `<span style="color: transparent;">${userTypedText}</span>`;
        const visiblePart = `<span style="color: #9e9e9e;">${completionSuffix}</span>`;

        ghostOverlay.innerHTML = invisiblePart + visiblePart;
        ghostOverlay.classList.add('agent-ghost-text-visible');

        // Store the full suggestion for Tab acceptance
        textarea.dataset.suggestion = userTypedText + completionSuffix;
    } else {
        ghostOverlay.classList.remove('agent-ghost-text-visible');
        ghostOverlay.innerHTML = '';
        textarea.dataset.suggestion = '';
    }
}

/**
 * Handles keyboard shortcuts (Tab for accepting suggestion)
 */
function handleAutofillKeydown(e) {
    const textarea = e.target;
    const suggestion = textarea.dataset.suggestion;

    // Tab key = Accept suggestion
    if (e.key === 'Tab' && suggestion) {
        e.preventDefault();

        textarea.value = suggestion;
        textarea.dataset.suggestion = '';

        // Clear ghost
        const ghostOverlay = document.getElementById('agent-ghost-text');
        if (ghostOverlay) {
            ghostOverlay.classList.remove('agent-ghost-text-visible');
            ghostOverlay.textContent = '';
        }

        showToast('✅ Suggestion accepted!');

        // Trigger input event to potentially show next suggestion
        textarea.dispatchEvent(new Event('input'));
    }
}

/**
 * Simulates realistic typing for demonstration
 */
function simulateTypingDemo(textarea) {
    const demoText = 'The chart shows';
    let index = 0;

    const typeChar = () => {
        if (index < demoText.length) {
            textarea.value += demoText[index];
            textarea.dispatchEvent(new Event('input'));
            index++;
            setTimeout(typeChar, 100 + Math.random() * 100); // Vary typing speed
        }
    };

    // Start typing after a short delay
    setTimeout(typeChar, 500);
}

// =============================================================================
// MODULE G ENHANCED: PER-CHART AUTOFILL WITH VLM
// =============================================================================

/**
 * Injects autofill for all detected charts on the page
 */
function injectAutofillForAllCharts() {
    agentLog('Injecting autofill for all charts...');

    // ROBUST APPROACH: Find all SVG/Canvas elements (actual charts)
    // Then walk up to find their logical container
    const svgElements = Array.from(document.querySelectorAll('svg'));
    const canvasElements = Array.from(document.querySelectorAll('canvas'));
    const allChartElements = [...svgElements, ...canvasElements];

    agentLog(`Found ${allChartElements.length} chart elements (SVG/Canvas)`);

    if (allChartElements.length === 0) {
        showToast('❌ No charts found. Ensure Voyager has rendered visualizations.');
        return;
    }

    // Get unique parent containers
    const chartContainers = new Set();

    allChartElements.forEach(chartEl => {
        // Walk up to find a suitable container (not the whole document)
        let container = chartEl.parentElement;
        let depth = 0;

        while (container && depth < 10) {
            const rect = container.getBoundingClientRect();

            // Look for a container that:
            // 1. Is reasonably sized (likely a chart card)
            // 2. Contains text (title/labels)
            // 3. Is not the whole viewport
            const hasText = container.innerText && container.innerText.length > 5;
            const isReasonableSize = rect.width > 150 && rect.width < 800 && rect.height > 150;

            if (hasText && isReasonableSize) {
                chartContainers.add(container);
                break;
            }

            container = container.parentElement;
            depth++;
        }

        // Fallback: if no suitable container found, use the direct parent
        if (depth >= 10 && chartEl.parentElement) {
            chartContainers.add(chartEl.parentElement);
        }
    });

    agentLog(`Identified ${chartContainers.size} unique chart containers`);

    if (chartContainers.size === 0) {
        showToast('⚠️ Found chart elements but could not identify containers');
        return;
    }

    let injectedCount = 0;

    chartContainers.forEach((chart, index) => {
        // Skip if already has autofill
        const chartId = `chart-${index}`;
        if (AgentState.autofillInstances.has(chartId)) {
            agentLog(`Skipping ${chartId} - already has autofill`);
            return;
        }

        // Extract chart context
        const context = extractChartContext(chart, chartId);

        // Create and inject autofill UI
        const autofillUI = createChartAutofillUI(chartId, context);

        // Inject after chart (or as last child)
        chart.appendChild(autofillUI.wrapper);

        // Store instance
        AgentState.autofillInstances.set(chartId, {
            textarea: autofillUI.textarea,
            context,
            element: chart
        });

        injectedCount++;
        agentLog(`✅ Injected autofill for ${chartId}: "${context.title}"`);
    });

    showToast(`✨ Autofill enabled for ${injectedCount} chart(s)!`);
    updateButtonText('Enable for All Charts', `✓ ${injectedCount} Charts Active`);
}

/**
 * Extracts metadata from a chart element
 */
function extractChartContext(chartElement, chartId) {
    // Try to find title
    const titleEl = chartElement.querySelector('h3, .title, [class*="title"]');
    const title = titleEl ? titleEl.textContent.trim() : 'Untitled Chart';

    // Try to extract field names from text content
    const text = chartElement.innerText || '';
    const fields = [];

    // Common patterns: "Cylinders # COUNT", "Year (Year)"
    const fieldMatches = text.match(/[A-Z][a-z]+(?:\s*\([^)]+\))?/g) || [];
    fieldMatches.forEach(f => {
        if (f.length > 2 && !fields.includes(f)) {
            fields.push(f);
        }
    });

    return {
        chartId,
        title,
        fields: fields.slice(0, 3), // Top 3
        element: chartElement
    };
}

/**
 * Creates the autofill UI for a specific chart
 */
function createChartAutofillUI(chartId, context) {
    const wrapper = createElement('div', {
        className: 'agent-chart-autofill',
        'data-chart-id': chartId
    });

    // Textarea
    const textarea = createElement('textarea', {
        id: `agent-text-${chartId}`,
        className: 'agent-interpretation-box',
        placeholder: `Describe this ${context.title}... (Type or click "AI Analyze")`
    });

    // Ghost overlay
    const ghostOverlay = createElement('div', {
        id: `agent-ghost-${chartId}`,
        className: 'agent-ghost-text'
    });

    // Button row
    const buttonRow = createElement('div', {
        className: 'agent-autofill-buttons'
    });

    // AI Analyze button
    const aiBtn = createElement('button', {
        className: 'agent-analyze-btn'
    }, '🤖 AI Analyze');

    aiBtn.addEventListener('click', () => analyzeChartWithAI(chartId));

    // Save button
    const saveBtn = createElement('button', {
        className: 'agent-save-btn'
    }, '💾 Save');

    saveBtn.addEventListener('click', () => saveChartDescription(chartId));

    buttonRow.appendChild(aiBtn);
    buttonRow.appendChild(saveBtn);

    wrapper.appendChild(textarea);
    wrapper.appendChild(ghostOverlay);
    wrapper.appendChild(buttonRow);

    // Bind events
    textarea.addEventListener('input', (e) => handleChartAutofillInput(e, chartId));
    textarea.addEventListener('keydown', (e) => handleChartAutofillKeydown(e, chartId));

    return { wrapper, textarea, ghostOverlay };
}

/**
 * Handles input for per-chart autofill
 */
function handleChartAutofillInput(e, chartId) {
    const textarea = e.target;
    const ghostOverlay = document.getElementById(`agent-ghost-${chartId}`);

    if (!ghostOverlay) return;

    const currentText = textarea.value.toLowerCase();
    const userTypedText = textarea.value;
    let completionSuffix = '';

    // Static pattern matching (instant feedback)
    for (const [prefix, suffix] of Object.entries(SUGGESTION_PATTERNS)) {
        if (currentText.endsWith(prefix)) {
            completionSuffix = suffix;
            break;
        }
    }

    if (completionSuffix) {
        const invisiblePart = `<span style="color: transparent;">${userTypedText}</span>`;
        const visiblePart = `<span style="color: #9e9e9e;">${completionSuffix}</span>`;

        ghostOverlay.innerHTML = invisiblePart + visiblePart;
        ghostOverlay.classList.add('agent-ghost-text-visible');

        textarea.dataset.suggestion = userTypedText + completionSuffix;
    } else {
        ghostOverlay.classList.remove('agent-ghost-text-visible');
        ghostOverlay.innerHTML = '';
        textarea.dataset.suggestion = '';
    }
}

/**
 * Handles keydown for per-chart autofill
 */
function handleChartAutofillKeydown(e, chartId) {
    const textarea = e.target;
    const suggestion = textarea.dataset.suggestion;

    if (e.key === 'Tab' && suggestion) {
        e.preventDefault();

        textarea.value = suggestion;
        textarea.dataset.suggestion = '';

        const ghostOverlay = document.getElementById(`agent-ghost-${chartId}`);
        if (ghostOverlay) {
            ghostOverlay.classList.remove('agent-ghost-text-visible');
            ghostOverlay.innerHTML = '';
        }

        showToast('✅ Suggestion accepted!');
        textarea.dispatchEvent(new Event('input'));
    }
}

/**
 * Analyzes a chart using GPT-4o Vision
 */
async function analyzeChartWithAI(chartId) {
    const instance = AgentState.autofillInstances.get(chartId);
    if (!instance) return;

    const { textarea, context, element } = instance;

    // Check API key
    const apiKey = await getAPIKey();
    if (!apiKey) {
        showToast('❌ Please configure your OpenAI API key first!');
        openAISettings();
        return;
    }

    // Show loading
    textarea.placeholder = '🔄 Analyzing chart with AI...';
    textarea.disabled = true;

    try {
        // Capture chart as image
        const imageData = await captureChartImage(element);

        // Call GPT-4o
        const prompt = `Analyze this visualization titled "${context.title}". Provide a concise 1-2 sentence description highlighting the key insight, trend, or pattern shown in the data.`;

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: prompt },
                            {
                                type: 'image_url',
                                image_url: {
                                    url: imageData,
                                    detail: 'low' // Reduce cost
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 150
            })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const aiDescription = data.choices[0].message.content.trim();

        // Insert AI suggestion
        textarea.value = aiDescription;
        textarea.placeholder = `Describe this ${context.title}...`;
        textarea.disabled = false;
        textarea.focus();

        showToast('✅ AI analysis complete!');
        agentLog(`AI analysis for ${chartId}: ${aiDescription}`);

    } catch (error) {
        console.error('AI analysis failed:', error);
        showToast('❌ AI analysis failed. Check console for details.');
        textarea.placeholder = `Describe this ${context.title}...`;
        textarea.disabled = false;
    }
}

/**
 * Captures a chart element as base64 image
 */
async function captureChartImage(element) {
    // Try to find SVG or Canvas
    const svg = element.querySelector('svg');
    const canvas = element.querySelector('canvas');

    if (canvas) {
        // Direct canvas export
        return canvas.toDataURL('image/png');
    } else if (svg) {
        // Convert SVG to canvas then to dataURL
        const svgData = new XMLSerializer().serializeToString(svg);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgBlob);

        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = svg.width.baseVal.value || 400;
                tempCanvas.height = svg.height.baseVal.value || 300;

                const ctx = tempCanvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                const dataURL = tempCanvas.toDataURL('image/png');
                URL.revokeObjectURL(url);
                resolve(dataURL);
            };
            img.onerror = reject;
            img.src = url;
        });
    } else {
        throw new Error('No SVG or Canvas found in chart element');
    }
}

/**
 * Saves a chart description to storage
 */
function saveChartDescription(chartId) {
    const instance = AgentState.autofillInstances.get(chartId);
    if (!instance) return;

    const text = instance.textarea.value.trim();
    if (!text) {
        showToast('⚠️ Please add a description first');
        return;
    }

    chrome.storage.local.get(['chartDescriptions'], (result) => {
        const descriptions = result.chartDescriptions || {};

        descriptions[chartId] = {
            text,
            title: instance.context.title,
            fields: instance.context.fields,
            timestamp: new Date().toISOString()
        };

        chrome.storage.local.set({ chartDescriptions: descriptions }, () => {
            showToast('💾 Description saved!');
            agentLog(`Saved description for ${chartId}`);
        });
    });
}

/**
 * Opens AI settings modal
 */
function openAISettings() {
    // Remove existing modal if present
    const existing = document.getElementById('agent-settings-modal');
    if (existing) existing.remove();

    const modal = createElement('div', {
        id: 'agent-settings-modal',
        className: 'agent-settings-modal'
    });

    const content = createElement('div', {
        className: 'agent-settings-content'
    }, `
        <h3>⚙️ AI Settings</h3>
        <p style="font-size: 12px; color: #5F6368; margin-bottom: 12px;">
            Configure your OpenAI API key for GPT-4o Vision chart analysis.
        </p>
        <label style="display: block; margin-bottom: 6px; font-weight: 500;">OpenAI API Key:</label>
        <input type="password" id="agent-api-key-input" placeholder="sk-..." 
               style="width: 100%; padding: 8px; border: 1px solid #DADCE0; border-radius: 6px; margin-bottom: 12px;">
        <div style="font-size: 11px; color: #EA4335; margin-bottom: 12px;">
            ⚠️ Each AI analysis costs ~$0.01-0.02. Your key is stored locally.
        </div>
        <div style="display: flex; gap: 8px;">
            <button id="agent-save-api-key" style="flex: 1; padding: 8px; background: #4285F4; color: white; border: none; border-radius: 6px; cursor: pointer;">
                Save Key
            </button>
            <button id="agent-export-descriptions" style="flex: 1; padding: 8px; background: #34A853; color: white; border: none; border-radius: 6px; cursor: pointer;">
                📥 Export All
            </button>
            <button id="agent-close-settings" style="padding: 8px 16px; background: #F8F9FA; border: 1px solid #DADCE0; border-radius: 6px; cursor: pointer;">
                Close
            </button>
        </div>
    `);

    modal.appendChild(content);
    document.body.appendChild(modal);

    // Load existing key
    chrome.storage.local.get(['openaiAPIKey'], (result) => {
        if (result.openaiAPIKey) {
            document.getElementById('agent-api-key-input').value = result.openaiAPIKey;
        }
    });

    // Save handler
    document.getElementById('agent-save-api-key').addEventListener('click', () => {
        const key = document.getElementById('agent-api-key-input').value.trim();
        if (!key.startsWith('sk-')) {
            showToast('❌ Invalid key format. Should start with "sk-"');
            return;
        }

        chrome.storage.local.set({ openaiAPIKey: key }, () => {
            AgentState.apiKeyConfigured = true;
            showToast('✅ API key saved!');
        });
    });

    // Export handler
    document.getElementById('agent-export-descriptions').addEventListener('click', exportAllDescriptions);

    // Close handler
    document.getElementById('agent-close-settings').addEventListener('click', () => {
        modal.remove();
    });
}

/**
 * Gets the stored API key
 */
async function getAPIKey() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['openaiAPIKey'], (result) => {
            resolve(result.openaiAPIKey || null);
        });
    });
}

/**
 * Exports all saved descriptions as JSON
 */
function exportAllDescriptions() {
    chrome.storage.local.get(['chartDescriptions'], (result) => {
        const data = result.chartDescriptions || {};

        if (Object.keys(data).length === 0) {
            showToast('⚠️ No descriptions to export');
            return;
        }

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = createElement('a', {
            href: url,
            download: `voyager-chart-descriptions-${Date.now()}.json`
        });

        a.click();
        URL.revokeObjectURL(url);

        showToast(`✅ Exported ${Object.keys(data).length} description(s)!`);
    });
}



// =============================================================================
// DEBUG FUNCTIONS
// =============================================================================

/**
 * Logs all detected DOM targets to console
 */
function logDOMTargets() {
    agentLog('=== DOM TARGET ANALYSIS ===');

    for (const [name, selector] of Object.entries(DOM_TARGETS)) {
        const elements = safeQueryAll(selector);
        console.group(`${name} (${elements.length} found)`);
        console.log('Selector:', selector);
        elements.forEach((el, i) => {
            console.log(`  [${i}]`, el, el.className);
        });
        console.groupEnd();
    }

    showToast('DOM targets logged to console (press F12)');
}

/**
 * Briefly highlights all detected targets
 */
function highlightAllTargets() {
    agentLog('Highlighting all targets');

    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
        '#FFEEAD', '#D4A5A5', '#9B59B6', '#3498DB'
    ];

    let colorIndex = 0;

    for (const [name, selector] of Object.entries(DOM_TARGETS)) {
        const elements = safeQueryAll(selector);
        const color = colors[colorIndex % colors.length];

        elements.forEach(el => {
            el.style.outline = `3px solid ${color}`;
            el.style.outlineOffset = '2px';

            // Add label
            const label = createElement('div', {
                className: 'agent-debug-label',
                style: { backgroundColor: color }
            }, name);

            el.style.position = el.style.position || 'relative';
            el.appendChild(label);
        });

        colorIndex++;
    }

    // Remove highlights after 3 seconds
    setTimeout(() => {
        document.querySelectorAll('.agent-debug-label').forEach(el => el.remove());
        for (const selector of Object.values(DOM_TARGETS)) {
            safeQueryAll(selector).forEach(el => {
                el.style.outline = '';
                el.style.outlineOffset = '';
            });
        }
    }, 3000);

    showToast('Targets highlighted for 3 seconds');
}

/**
 * Shows a toast notification
 */
function showToast(message) {
    const existing = document.querySelector('.agent-toast');
    if (existing) existing.remove();

    const toast = createElement('div', {
        className: 'agent-toast'
    }, message);

    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('agent-toast-visible'));

    setTimeout(() => {
        toast.classList.remove('agent-toast-visible');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// =============================================================================
// INITIALIZATION
// =============================================================================

/**
 * Initialize the extension when DOM is ready
 */
function initialize() {
    agentLog('Voyager Agent Control Panel initializing...');

    // Wait a bit for React to render
    setTimeout(() => {
        createControlPanel();
        agentLog('Voyager Agent Control Panel ready!');
    }, 500);
}

// Run initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    initialize();
}

// Expose functions globally for debugging
window.VoyagerAgent = {
    toggleTheatreMode,
    resetToSimple,
    simulateFieldDrop,
    runFlipAnimation,
    toggleGhostMode,
    focusFilterPanel,
    resetPanels,
    logDOMTargets,
    highlightAllTargets,
    DOM_TARGETS,
    AgentState
};

agentLog('Voyager Agent module loaded. Access via window.VoyagerAgent');
