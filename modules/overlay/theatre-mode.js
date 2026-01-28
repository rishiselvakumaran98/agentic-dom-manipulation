/**
 * Voyager Agent - Theatre Mode Module
 * Spotlight/blur effects for cognitive offloading
 */

// =============================================================================
// THEATRE MODE (Beginner Mode with Spotlight)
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
        });

        // Highlight core charts and fields
        const charts = safeQueryAll(DOM_TARGETS.CHARTS);
        const coreShelves = [
            ...safeQueryAll(DOM_TARGETS.SHELF_X),
            ...safeQueryAll(DOM_TARGETS.SHELF_Y),
            ...safeQueryAll(DOM_TARGETS.FIELDS_PANEL),
            ...charts
        ];

        coreShelves.forEach(el => {
            if (!el.classList.contains('agent-blur')) {
                el.classList.add('agent-spotlight');
            }
        });

        // Add dark overlay
        document.body.classList.add('agent-mode-active');

        updateButtonText('Beginner Mode', '✓ Beginner Mode ON');
        showToast('🎭 Theatre Mode activated! Advanced options hidden.');
    } else {
        agentLog('Disabling Theatre Mode');

        // Remove all agent classes
        document.querySelectorAll('.agent-blur').forEach(el => el.classList.remove('agent-blur'));
        document.querySelectorAll('.agent-spotlight').forEach(el => el.classList.remove('agent-spotlight'));
        document.body.classList.remove('agent-mode-active');

        updateButtonText('✓ Beginner Mode ON', 'Beginner Mode');
        showToast('Theatre Mode deactivated');
    }
}

// =============================================================================
// GUIDED TOUR - Callout-based walkthrough with step navigation
// =============================================================================

/**
 * Tour state management
 */
var TourState = {
    isActive: false,
    currentStep: 0,
    steps: [],
    calloutElement: null
};

/**
 * Tour step definitions with callout positions
 */
var TOUR_STEPS = [
    {
        id: 'fields',
        selector: '[class*="data-pane"], [class*="field-list"]',
        title: 'Data Fields',
        description: 'These are attributes from your dataset. Drag them to encoding shelves to visualize.',
        position: 'right' // Callout appears to the right of element
    },
    {
        id: 'encoding',
        selector: '[class*="encoding-pane"], [class*="EncodingPane"]',
        title: 'Encoding Channels',
        description: 'Map data fields here to determine visual properties like position, color, and size.',
        position: 'left'
    },
    {
        id: 'wildcards',
        selector: '[class*="wildcard"], [class*="Wildcard"]',
        title: 'Wildcard Fields',
        description: 'Use these placeholders (e.g., Quantitative Fields) to let Voyager automatically explore visualizations.',
        position: 'right'
    },
    {
        id: 'charts',
        selector: '[class*="specified-view"], [class*="SpecifiedView"], .vega-embed',
        title: 'Specified View',
        description: 'Your custom visualization appears here based on your encoding choices.',
        position: 'bottom'
    },
    {
        id: 'related',
        selector: '[class*="related-views"], [class*="RelatedViews"]',
        title: 'Related Views',
        description: 'Voyager suggests alternative visualizations based on your data. Click any to explore!',
        position: 'top'
    }
];

/**
 * Start the guided tour
 */
function runGuidedTour() {
    agentLog('Starting Guided Tour');

    TourState.isActive = true;
    TourState.currentStep = 0;
    TourState.steps = TOUR_STEPS;

    showTourStep(0);
}

/**
 * Show a specific tour step with callout
 */
function showTourStep(stepIndex) {
    // Validate step index
    if (stepIndex < 0 || stepIndex >= TourState.steps.length) {
        endTour();
        return;
    }

    TourState.currentStep = stepIndex;
    const step = TourState.steps[stepIndex];

    // Remove existing callout
    removeCallout();

    // Find target element
    const target = safeQuery(step.selector);
    if (!target) {
        agentLog(`Tour step ${stepIndex}: Target not found for "${step.id}"`);
        // Skip to next step if target not found
        if (stepIndex < TourState.steps.length - 1) {
            showTourStep(stepIndex + 1);
        } else {
            endTour();
        }
        return;
    }

    // Highlight target element (no blur on others)
    target.classList.add('agent-tour-highlight');

    // Create and position callout
    createCallout(step, target, stepIndex);

    agentLog(`Showing tour step ${stepIndex + 1}/${TourState.steps.length}: ${step.title}`);
}

/**
 * Create a callout dialog positioned near the target element
 */
function createCallout(step, target, stepIndex) {
    const rect = target.getBoundingClientRect();
    const totalSteps = TourState.steps.length;

    // Create callout element
    const callout = document.createElement('div');
    callout.id = 'agent-tour-callout';
    callout.className = 'agent-tour-callout';

    callout.innerHTML = `
        <div class="agent-callout-header">
            <span class="agent-callout-step">Step ${stepIndex + 1} of ${totalSteps}</span>
            <button class="agent-callout-close" title="End Tour">✕</button>
        </div>
        <div class="agent-callout-title">${step.title}</div>
        <div class="agent-callout-desc">${step.description}</div>
        <div class="agent-callout-nav">
            <button class="agent-callout-btn agent-callout-prev" ${stepIndex === 0 ? 'disabled' : ''}>← Previous</button>
            <button class="agent-callout-btn agent-callout-next">${stepIndex === totalSteps - 1 ? 'Finish' : 'Next →'}</button>
        </div>
        <div class="agent-callout-arrow"></div>
    `;

    document.body.appendChild(callout);
    TourState.calloutElement = callout;

    // Position callout based on step.position
    positionCallout(callout, rect, step.position);

    // Add event listeners
    callout.querySelector('.agent-callout-close').addEventListener('click', endTour);
    callout.querySelector('.agent-callout-prev').addEventListener('click', () => {
        if (stepIndex > 0) showTourStep(stepIndex - 1);
    });
    callout.querySelector('.agent-callout-next').addEventListener('click', () => {
        if (stepIndex < totalSteps - 1) {
            showTourStep(stepIndex + 1);
        } else {
            endTour();
            showToast('🎉 Tour complete! You\'re ready to explore Voyager.');
        }
    });
}

/**
 * Position the callout relative to target element
 */
function positionCallout(callout, targetRect, position) {
    const calloutRect = callout.getBoundingClientRect();
    const margin = 15;

    let top, left;

    switch (position) {
        case 'right':
            top = targetRect.top + (targetRect.height / 2) - (calloutRect.height / 2);
            left = targetRect.right + margin;
            callout.classList.add('arrow-left');
            break;
        case 'left':
            top = targetRect.top + (targetRect.height / 2) - (calloutRect.height / 2);
            left = targetRect.left - calloutRect.width - margin;
            callout.classList.add('arrow-right');
            break;
        case 'bottom':
            top = targetRect.bottom + margin;
            left = targetRect.left + (targetRect.width / 2) - (calloutRect.width / 2);
            callout.classList.add('arrow-top');
            break;
        case 'top':
            top = targetRect.top - calloutRect.height - margin;
            left = targetRect.left + (targetRect.width / 2) - (calloutRect.width / 2);
            callout.classList.add('arrow-bottom');
            break;
        default:
            top = targetRect.bottom + margin;
            left = targetRect.left;
    }

    // Ensure callout stays within viewport
    top = Math.max(10, Math.min(top, window.innerHeight - calloutRect.height - 10));
    left = Math.max(10, Math.min(left, window.innerWidth - calloutRect.width - 10));

    callout.style.top = `${top}px`;
    callout.style.left = `${left}px`;
}

/**
 * Remove existing callout and highlights
 */
function removeCallout() {
    // Remove callout
    const existing = document.getElementById('agent-tour-callout');
    if (existing) existing.remove();

    // Remove all tour highlights
    document.querySelectorAll('.agent-tour-highlight').forEach(el => {
        el.classList.remove('agent-tour-highlight');
    });

    TourState.calloutElement = null;
}

/**
 * End the guided tour
 */
function endTour() {
    agentLog('Ending Guided Tour');
    removeCallout();
    TourState.isActive = false;
    TourState.currentStep = 0;
}

/**
 * Spotlight a specific area with a callout (single step, no navigation)
 * Default duration is 5 seconds (5000ms) as per user requirement
 */
function spotlightArea(areaName, duration = 5000) {
    agentLog(`Spotlighting area: ${areaName} for ${duration}ms`);

    // Find matching step
    const step = TOUR_STEPS.find(s => s.id === areaName.toLowerCase());
    if (!step) {
        showToast(`❌ Unknown area: ${areaName}`);
        return;
    }

    // Find target
    const target = safeQuery(step.selector);
    if (!target) {
        showToast(`⚠️ Area "${step.title}" not found on page`);
        return;
    }

    // Remove any existing
    removeCallout();

    // Add dark overlay for focus effect
    document.body.classList.add('agent-timed-spotlight-active');

    // Highlight target with enhanced styling
    target.classList.add('agent-tour-highlight');
    target.classList.add('agent-timed-spotlight');

    // Create simple callout (no nav buttons)
    const rect = target.getBoundingClientRect();
    const callout = document.createElement('div');
    callout.id = 'agent-tour-callout';
    callout.className = 'agent-tour-callout agent-spotlight-callout';

    // Add countdown timer display
    callout.innerHTML = `
        <div class="agent-callout-header-mini">
            <span class="agent-spotlight-timer">⏱️ ${Math.ceil(duration/1000)}s</span>
        </div>
        <div class="agent-callout-title">${step.title}</div>
        <div class="agent-callout-desc">${step.description}</div>
        <div class="agent-callout-arrow"></div>
    `;

    document.body.appendChild(callout);
    positionCallout(callout, rect, step.position);

    // Update countdown timer
    let remainingTime = Math.ceil(duration / 1000);
    const timerEl = callout.querySelector('.agent-spotlight-timer');
    
    const countdownInterval = setInterval(() => {
        remainingTime--;
        if (timerEl && remainingTime > 0) {
            timerEl.textContent = `⏱️ ${remainingTime}s`;
        }
    }, 1000);

    // Show toast with countdown
    showToast(`🔦 Focusing on ${step.title} for ${Math.ceil(duration/1000)} seconds...`);

    // Auto-dismiss after duration
    setTimeout(() => {
        clearInterval(countdownInterval);
        removeCallout();
        document.body.classList.remove('agent-timed-spotlight-active');
        target.classList.remove('agent-timed-spotlight');
        showToast(`Focus on ${step.title} complete!`);
    }, duration);
}

/**
 * Enhanced spotlight specifically for wildcards and encoding (5 second duration)
 * These are key areas users need to understand for building visualizations
 */
function spotlightWildcardsAndEncoding() {
    agentLog('Spotlighting Wildcards and Encoding areas');
    
    // Spotlight wildcards first for 5 seconds
    spotlightArea('wildcards', 5000);
    
    // Then spotlight encoding after wildcards finish
    setTimeout(() => {
        spotlightArea('encoding', 5000);
    }, 5500);
}

/**
 * Quick spotlight on multiple areas sequentially (5 seconds each)
 */
function spotlightSequence(areas, delayBetween = 5500) {
    areas.forEach((area, index) => {
        setTimeout(() => {
            spotlightArea(area, 5000);
        }, index * delayBetween);
    });
}

// =============================================================================
// CONTEXTUAL SPOTLIGHT (Field-based chart highlighting)
// =============================================================================

/**
 * Highlights charts that contain the field name, blurs others
 */
function handleFieldHover(fieldName) {
    agentLog(`handleFieldHover called with: "${fieldName}"`);

    // 1. Find all chart-like containers (cards)
    const potentialCharts = safeQueryAll(DOM_TARGETS.CHARTS + ", " + DOM_TARGETS.RELATED_VIEWS);

    agentLog(`Found ${potentialCharts.length} potential chart containers`);

    const chartsToHighlight = [];
    const chartsToBlur = [];

    // Normalize for matching - extract just the main field name
    // Handle cases like "Cylinders" or "▸ Cylinders" 
    const search = fieldName.toLowerCase().trim().replace(/^[▸▾►▼\s]+/, '');

    agentLog(`Searching for: "${search}"`);

    // 2. Classify charts - find individual chart cards, not entire sections
    const processedContainers = new Set();

    potentialCharts.forEach((el, idx) => {
        // For SVG/canvas elements, walk up to find the SMALLEST container that:
        // 1. Contains the chart
        // 2. Has a title or label text
        // We want individual chart cards, NOT the whole "Univariate Summaries" section

        let container = el.parentElement;
        let depth = 0;

        // Walk up but stop at a reasonable container (not too broad)
        while (container && depth < 5) {
            const rect = container.getBoundingClientRect();
            // A chart card is typically 150-600px wide, not the whole viewport
            const isReasonableSize = rect.width > 100 && rect.width < 700;
            const hasChartClass = container.className && (
                container.className.includes('vega') ||
                container.className.includes('view-') ||
                container.className.includes('chart')
            );

            if (isReasonableSize && hasChartClass) {
                break;
            }
            container = container.parentElement;
            depth++;
        }

        // Fallback if nothing found
        if (!container || depth >= 5) {
            container = el.parentElement || el;
        }

        // Skip if we already processed this container
        if (processedContainers.has(container)) return;
        processedContainers.add(container);

        // Get all text within this container
        const containerText = (container.innerText || container.textContent || "").toLowerCase();

        // Debug first few elements
        if (idx < 5) {
            const snippet = containerText.substring(0, 60).replace(/\n/g, ' ');
            const containerClass = container.className ? container.className.substring(0, 40) : 'no-class';
            agentLog(`  Chart[${idx}]: class="${containerClass}" text="${snippet}..." match=${containerText.includes(search)}`);
        }

        if (containerText.includes(search)) {
            chartsToHighlight.push(container);
        } else {
            chartsToBlur.push(container);
        }
    });

    agentLog(`Match results: ${chartsToHighlight.length} to highlight, ${chartsToBlur.length} to blur`);

    if (chartsToHighlight.length === 0) {
        agentLog(`⚠️ No charts matched for "${fieldName}"`);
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

    agentLog(`✅ Spotlighting ${chartsToHighlight.length} charts for "${fieldName}"`);
}

/**
 * Resets all spotlight/blur effects
 */
function resetSpotlights() {
    document.body.classList.remove('agent-mode-active');

    const allCharts = safeQueryAll(DOM_TARGETS.CHARTS);
    allCharts.forEach(el => {
        const container = el.closest('.view-list-item') || el.closest('.vega-embed') || el;

        container.classList.remove('agent-spotlight');
        container.classList.remove('agent-highlight');
        container.classList.remove('agent-blur');
    });
}
