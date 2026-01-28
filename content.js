/**
 * Voyager Agent Control Panel - Main Orchestrator
 * 
 * This is the main entry point that coordinates all agent modules.
 * Individual features are organized in separate module files.
 * 
 * Architecture:
 * - modules/core/: Shared utilities (state, DOM helpers, UI components)
 * - modules/mutate/: DOM mutations (field reordering, tooltips)
 * - modules/overlay/: DOM overlays (ghost preview, theatre mode)
 * - modules/insertion/: DOM insertions (autofill with VLM, chart assist)
 * 
 * DOM Manipulation Cases (per screenshot taxonomy):
 * ┌─────────────────────────────────────────────────────────────────┐
 * │ INSERT          │ MUTATE              │ RECOMPOSE              │
 * ├─────────────────┼─────────────────────┼────────────────────────┤
 * │ Overlay tooltip │ Highlight style     │ Reorder               │
 * │ Dynamic widget  │ Visibility change   │ Grouping              │
 * │ Text autofill   │ Representation      │ Layout                │
 * │ Chart assist    │ Attention mask      │                        │
 * └─────────────────┴─────────────────────┴────────────────────────┘
 */

// =============================================================================
// CONTROL PANEL INITIALIZATION
// =============================================================================

/**
 * Wrapped function caller with error logging
 */
function safeCall(fnName, fn) {
    return function () {
        console.log(`[Agent] Button clicked: ${fnName}`);
        try {
            if (typeof fn !== 'function') {
                console.error(`[Agent] ERROR: ${fnName} is not a function! Type: ${typeof fn}`);
                showToast(`❌ Error: ${fnName} is not loaded`);
                return;
            }
            fn.apply(this, arguments);
        } catch (e) {
            console.error(`[Agent] ERROR in ${fnName}:`, e);
            showToast(`❌ Error: ${e.message}`);
        }
    };
}

/**
 * Creates the floating control panel and appends it to document.body
 */
function createControlPanel() {
    // Log available functions for debugging
    console.log('[Agent] Checking function availability:');
    console.log('  toggleTheatreMode:', typeof toggleTheatreMode);
    console.log('  injectTooltips:', typeof injectTooltips);
    console.log('  toggleGhostMode:', typeof toggleGhostMode);
    console.log('  runFlipAnimation:', typeof runFlipAnimation);
    console.log('  reorderFieldsByUsage:', typeof reorderFieldsByUsage);
    console.log('  injectAutofillForAllCharts:', typeof injectAutofillForAllCharts);
    console.log('  injectChartAssistButtons:', typeof injectChartAssistButtons);
    console.log('  openAISettings:', typeof openAISettings);
    console.log('  DOM_TARGETS:', typeof DOM_TARGETS);
    console.log('  AgentState:', typeof AgentState);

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

    // =========================================================================
    // SECTION A: Theatre Mode & Guided Focus (MUTATE: Attention Mask)
    // =========================================================================
    const theatreSection = createSection('🎭 Theatre Mode', [
        createButton('Beginner Mode', 'agent-btn-primary', safeCall('toggleTheatreMode', toggleTheatreMode)),
        createButton('🎓 Guided Tour', 'agent-btn-secondary', safeCall('runGuidedTour', runGuidedTour)),
    ], 'Spotlight charts and hide advanced controls');

    // =========================================================================
    // SECTION A2: Timed Spotlights (5 seconds each) - MUTATE: Highlight Style
    // =========================================================================
    const spotlightSection = createSection('🔦 Focus Areas (5s)', [
        createButton('📊 Fields', 'agent-btn-ghost', safeCall('spotlightArea(fields)', () => spotlightArea('fields'))),
        createButton('🎯 Encoding', 'agent-btn-ghost', safeCall('spotlightArea(encoding)', () => spotlightArea('encoding'))),
        createButton('🃏 Wildcards', 'agent-btn-ghost', safeCall('spotlightArea(wildcards)', () => spotlightArea('wildcards'))),
        createButton('📈 Charts', 'agent-btn-ghost', safeCall('spotlightArea(charts)', () => spotlightArea('charts'))),
        createButton('🔄 All Sequence', 'agent-btn-secondary', safeCall('spotlightSequence', () => spotlightSequence(['fields', 'encoding', 'wildcards', 'charts']))),
    ], 'Click to highlight an area for 5 seconds');

    // =========================================================================
    // SECTION B: Field Tooltips (INSERT: Overlay Tooltip)
    // =========================================================================
    const tooltipSection = createSection('💬 Field Tooltips', [
        createButton('Add Tooltips', 'agent-btn-primary', safeCall('injectTooltips', injectTooltips)),
        createButton('Remove Tooltips', 'agent-btn-secondary', safeCall('removeTooltips', removeTooltips))
    ], 'Hover explanations on data fields');

    // =========================================================================
    // SECTION C: Ghost Preview (MUTATE: Visibility Change)
    // =========================================================================
    const ghostSection = createSection('👻 Ghost Previews', [
        createButton('Toggle Ghost Mode', 'agent-btn-primary', safeCall('toggleGhostMode', toggleGhostMode))
    ], 'Spotlight charts when hovering fields');

    // =========================================================================
    // SECTION D: Field Reorder (RECOMPOSE: Reorder)
    // =========================================================================
    const reorderSection = createSection('🧲 Field Reorder', [
        createButton('Prioritize Unused', 'agent-btn-primary', safeCall('reorderFieldsByUsage', reorderFieldsByUsage)),
        createButton('"Origin" to Top', 'agent-btn-secondary', safeCall('runFlipAnimation(Origin)', () => runFlipAnimation('Origin'))),
        createButton('"Cylinders" to Top', 'agent-btn-ghost', safeCall('runFlipAnimation(Cylinders)', () => runFlipAnimation('Cylinders')))
    ], 'FLIP animation - unused fields first');

    // =========================================================================
    // SECTION E: Chart Assist Buttons (INSERT: Dynamic Widget)
    // =========================================================================
    const chartAssistSection = createSection('🎯 Chart Assist', [
        createButton('Add Chart Assist', 'agent-btn-primary', safeCall('injectChartAssistButtons', injectChartAssistButtons)),
        createButton('Remove Buttons', 'agent-btn-secondary', safeCall('removeChartAssistButtons', removeChartAssistButtons))
    ], 'Polish/Interpret/Assist buttons on charts');

    // =========================================================================
    // SECTION F: DOM Autofill (INSERT: Text Autofill)
    // =========================================================================
    const autofillSection = createSection('✨ DOM Autofill', [
        createButton('Enable for All Charts', 'agent-btn-primary', safeCall('injectAutofillForAllCharts', injectAutofillForAllCharts)),
        createButton('⚙️ AI Settings', 'agent-btn-secondary', safeCall('openAISettings', openAISettings))
    ], 'AI-powered text completion');

    // =========================================================================
    // SECTION G: Debug Info
    // =========================================================================
    const debugSection = createSection('🐛 Debug', [
        createButton('Log DOM Targets', 'agent-btn-ghost', safeCall('logDOMTargets', logDOMTargets)),
        createButton('Test Toast', 'agent-btn-ghost', () => showToast('Test notification! ✅'))
    ], 'Debugging utilities');

    // Append all sections
    content.appendChild(theatreSection);
    content.appendChild(spotlightSection);
    content.appendChild(tooltipSection);
    content.appendChild(ghostSection);
    content.appendChild(reorderSection);
    content.appendChild(chartAssistSection);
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

    agentLog('✅ Control panel initialized');
}

// =============================================================================
// DEBUG UTILITIES
// =============================================================================

/**
 * Logs all DOM target selectors and their match counts
 */
function logDOMTargets() {
    agentLog('=== DOM Targets Debug ===');

    Object.entries(DOM_TARGETS).forEach(([key, selector]) => {
        const matches = safeQueryAll(selector);
        agentLog(`${key}: ${matches.length} matches`);
        if (matches.length > 0 && matches.length < 5) {
            matches.forEach((el, i) => {
                agentLog(`  [${i}] ${el.tagName}.${el.className.toString().substring(0, 30)}`);
            });
        }
    });

    showToast('📋 DOM targets logged to console');
}

// =============================================================================
// INITIALIZATION
// =============================================================================

/**
 * Initialize the agent panel when page is ready
 */
function initializeAgent() {
    agentLog('🧙 Voyager Agent initializing...');

    // Wait a bit for Voyager to fully render
    setTimeout(() => {
        createControlPanel();
        agentLog('🎉 Voyager Agent ready!');
    }, 1000);
}

// Run initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAgent);
} else {
    initializeAgent();
}
