/**
 * Voyager Agent - Ghost Preview Module
 * Shows preview overlay when hovering fields (Contextual Spotlight)
 */

// =============================================================================
// GHOST MODE (Hover-based Chart Spotlight)
// =============================================================================

/**
 * Toggles ghost preview mode (Contextual Spotlight)
 */
function toggleGhostMode() {
    AgentState.ghostModeActive = !AgentState.ghostModeActive;

    if (AgentState.ghostModeActive) {
        updateButtonText('Toggle Ghost Mode', '✓ Ghost Mode ON');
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
        // Extract field name WITHOUT tooltip text
        // Clone the element and remove tooltip before getting text
        const clone = fieldItem.cloneNode(true);
        const tooltip = clone.querySelector('.agent-field-tooltip');
        if (tooltip) tooltip.remove();

        const fieldName = clone.textContent.trim();

        // Optimization: Don't re-run if we're still on the same field
        if (AgentState.lastHoveredField === fieldName) return;

        AgentState.lastHoveredField = fieldName;
        agentLog('Field hover detected (clean):', fieldName);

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
