/**
 * Voyager Agent - Chart Assist Module
 * Inserts small action buttons near each chart for polish/interpret/assist functionality
 * 
 * DOM Manipulation Type: INSERT (Dynamic Widget)
 * Adds floating action buttons that overlay on chart elements
 */

// =============================================================================
// CHART ASSIST CONFIGURATION
// =============================================================================

var ChartAssistState = {
    assistButtons: new Map(), // chartId -> button element
    activePopover: null,
    interpretations: new Map() // chartId -> interpretation text
};

// Quick action definitions
var CHART_ACTIONS = {
    interpret: {
        icon: '💡',
        label: 'Interpret',
        description: 'Get AI-powered interpretation of this chart'
    },
    polish: {
        icon: '✨',
        label: 'Polish',
        description: 'Improve chart appearance and clarity'
    },
    assist: {
        icon: '🤖',
        label: 'Assist',
        description: 'Get suggestions for this visualization'
    },
    export: {
        icon: '📤',
        label: 'Export',
        description: 'Save chart as image or data'
    }
};

// =============================================================================
// CHART ASSIST BUTTON INJECTION
// =============================================================================

/**
 * Injects assist buttons for all detected charts
 */
function injectChartAssistButtons() {
    agentLog('Injecting chart assist buttons...');

    // Find all chart elements
    const chartElements = findAllChartElements();

    if (chartElements.length === 0) {
        showToast('❌ No charts found. Ensure visualizations are rendered.');
        return;
    }

    let injectedCount = 0;

    chartElements.forEach((chart, index) => {
        const chartId = `assist-chart-${index}`;

        // Skip if already has assist button
        if (ChartAssistState.assistButtons.has(chartId)) {
            return;
        }

        // Create and inject the assist button
        const assistButton = createAssistButton(chartId, chart);

        if (assistButton) {
            ChartAssistState.assistButtons.set(chartId, assistButton);
            injectedCount++;
        }
    });

    if (injectedCount > 0) {
        showToast(`🎯 Added assist buttons to ${injectedCount} chart(s)!`);
        updateButtonText('Add Chart Assist', `✓ ${injectedCount} Charts`);
    } else {
        showToast('All charts already have assist buttons.');
    }
}

/**
 * Removes all chart assist buttons
 */
function removeChartAssistButtons() {
    ChartAssistState.assistButtons.forEach((button, chartId) => {
        button.remove();
    });
    ChartAssistState.assistButtons.clear();

    // Close any open popovers
    closeAssistPopover();

    showToast('Chart assist buttons removed');
    updateButtonText(`✓ Charts`, 'Add Chart Assist');
}

/**
 * Finds all chart elements on the page
 */
function findAllChartElements() {
    const charts = new Set();

    // SVG charts (Vega/D3)
    document.querySelectorAll('svg').forEach(svg => {
        const parent = findChartContainer(svg);
        if (parent && isValidChartContainer(parent)) {
            charts.add(parent);
        }
    });

    // Canvas charts (Chart.js, etc.)
    document.querySelectorAll('canvas').forEach(canvas => {
        const parent = findChartContainer(canvas);
        if (parent && isValidChartContainer(parent)) {
            charts.add(parent);
        }
    });

    // Vega-embed containers
    document.querySelectorAll('.vega-embed').forEach(embed => {
        if (isValidChartContainer(embed)) {
            charts.add(embed);
        }
    });

    return Array.from(charts);
}

/**
 * Finds the appropriate container for a chart element
 */
function findChartContainer(element) {
    let container = element.parentElement;
    let depth = 0;

    while (container && depth < 8) {
        const rect = container.getBoundingClientRect();
        const isReasonableSize = rect.width > 100 && rect.width < 900 && rect.height > 80;

        if (isReasonableSize && hasChartCharacteristics(container)) {
            return container;
        }

        container = container.parentElement;
        depth++;
    }

    return element.parentElement;
}

/**
 * Checks if container has chart-like characteristics
 */
function hasChartCharacteristics(container) {
    const className = container.className || '';
    const hasChartClass = /vega|chart|view|plot|vis/i.test(className);
    const hasSvgOrCanvas = container.querySelector('svg, canvas') !== null;

    return hasChartClass || hasSvgOrCanvas;
}

/**
 * Validates that a container is suitable for an assist button
 */
function isValidChartContainer(container) {
    const rect = container.getBoundingClientRect();
    return rect.width > 80 && rect.height > 60 && rect.width < 1200;
}

// =============================================================================
// ASSIST BUTTON CREATION
// =============================================================================

/**
 * Creates the floating assist button for a chart
 */
function createAssistButton(chartId, chartContainer) {
    // Create button wrapper
    const wrapper = createElement('div', {
        className: 'agent-chart-assist-wrapper',
        'data-chart-id': chartId
    });

    // Create main assist button (floating action button)
    const mainBtn = createElement('button', {
        className: 'agent-chart-assist-btn',
        title: 'Chart Actions'
    }, '🎯');

    // Add click handler
    mainBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleAssistPopover(chartId, chartContainer, wrapper);
    });

    wrapper.appendChild(mainBtn);

    // Position the wrapper relative to chart
    chartContainer.style.position = 'relative';
    chartContainer.appendChild(wrapper);

    return wrapper;
}

/**
 * Toggles the assist actions popover
 */
function toggleAssistPopover(chartId, chartContainer, buttonWrapper) {
    // Close existing popover if open
    if (ChartAssistState.activePopover) {
        closeAssistPopover();
        // If clicking the same button, just close
        if (ChartAssistState.activePopover === chartId) {
            ChartAssistState.activePopover = null;
            return;
        }
    }

    // Create popover
    const popover = createAssistPopover(chartId, chartContainer);
    buttonWrapper.appendChild(popover);

    // Animate in
    requestAnimationFrame(() => {
        popover.classList.add('agent-popover-visible');
    });

    ChartAssistState.activePopover = chartId;
}

/**
 * Creates the popover with action buttons
 */
function createAssistPopover(chartId, chartContainer) {
    const popover = createElement('div', {
        className: 'agent-assist-popover',
        'data-chart-id': chartId
    });

    // Popover header
    const header = createElement('div', {
        className: 'agent-popover-header'
    }, '🎯 Chart Actions');

    popover.appendChild(header);

    // Action buttons
    const actionsContainer = createElement('div', {
        className: 'agent-popover-actions'
    });

    Object.entries(CHART_ACTIONS).forEach(([actionKey, action]) => {
        const actionBtn = createElement('button', {
            className: 'agent-popover-action-btn',
            title: action.description
        });

        actionBtn.innerHTML = `
            <span class="action-icon">${action.icon}</span>
            <span class="action-label">${action.label}</span>
        `;

        actionBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            executeChartAction(actionKey, chartId, chartContainer);
        });

        actionsContainer.appendChild(actionBtn);
    });

    popover.appendChild(actionsContainer);

    // Close button
    const closeBtn = createElement('button', {
        className: 'agent-popover-close',
        title: 'Close'
    }, '✕');

    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeAssistPopover();
    });

    popover.appendChild(closeBtn);

    return popover;
}

/**
 * Closes any open assist popover
 */
function closeAssistPopover() {
    const popovers = document.querySelectorAll('.agent-assist-popover');
    popovers.forEach(popover => {
        popover.classList.remove('agent-popover-visible');
        setTimeout(() => popover.remove(), 200);
    });
    ChartAssistState.activePopover = null;
}

// =============================================================================
// CHART ACTIONS EXECUTION
// =============================================================================

/**
 * Executes a chart action
 */
function executeChartAction(actionKey, chartId, chartContainer) {
    agentLog(`Executing ${actionKey} for ${chartId}`);

    switch (actionKey) {
        case 'interpret':
            interpretChart(chartId, chartContainer);
            break;
        case 'polish':
            polishChart(chartId, chartContainer);
            break;
        case 'assist':
            assistChart(chartId, chartContainer);
            break;
        case 'export':
            exportChart(chartId, chartContainer);
            break;
        default:
            showToast(`Unknown action: ${actionKey}`);
    }

    closeAssistPopover();
}

/**
 * Interprets the chart and provides insights
 */
function interpretChart(chartId, chartContainer) {
    showToast('💡 Analyzing chart...');

    // Extract chart context
    const context = extractChartContextForAssist(chartContainer);

    // Generate interpretation (in production, this would call AI)
    const interpretation = generateChartInterpretation(context);

    // Show interpretation in a modal/tooltip
    showInterpretationModal(chartId, interpretation, chartContainer);

    // Store interpretation
    ChartAssistState.interpretations.set(chartId, interpretation);
}

/**
 * Extracts context from a chart for AI interpretation
 */
function extractChartContextForAssist(chartContainer) {
    const context = {
        title: '',
        fields: [],
        chartType: 'unknown',
        textContent: ''
    };

    // Try to find title
    const titleEl = chartContainer.querySelector('h3, h4, .title, [class*="title"]');
    if (titleEl) {
        context.title = titleEl.textContent.trim();
    }

    // Get all text content
    context.textContent = (chartContainer.innerText || '').substring(0, 500);

    // Try to detect chart type from SVG elements
    const svg = chartContainer.querySelector('svg');
    if (svg) {
        if (svg.querySelector('rect:not([width="0"])')) context.chartType = 'bar';
        else if (svg.querySelector('circle')) context.chartType = 'scatter';
        else if (svg.querySelector('path[d*="L"]')) context.chartType = 'line';
        else if (svg.querySelector('path[d*="A"]')) context.chartType = 'arc/pie';
    }

    return context;
}

/**
 * Generates a chart interpretation (mock - would use AI in production)
 */
function generateChartInterpretation(context) {
    const interpretations = {
        bar: `This bar chart shows the distribution of values across categories. ${context.title ? `"${context.title}" suggests ` : 'The visualization suggests '}comparing discrete groups. Look for the tallest bars to identify dominant categories.`,
        scatter: `This scatter plot visualizes the relationship between two variables. Look for clusters, outliers, and trends. ${context.title ? `Based on "${context.title}", ` : ''}you can identify correlations by observing the overall pattern direction.`,
        line: `This line chart displays trends over a continuous axis. ${context.title ? `"${context.title}" shows ` : 'It shows '}how values change progressively. Look for upward/downward trends and inflection points.`,
        'arc/pie': `This chart shows proportions of a whole. Each segment represents a percentage of the total. ${context.title ? `"${context.title}" helps ` : 'This helps '}understand the relative size of different categories.`,
        unknown: `This visualization presents data in a graphical format. ${context.title ? `"${context.title}" ` : 'The chart '}appears to encode data using visual properties like position, size, or color. Hover over elements for details.`
    };

    return interpretations[context.chartType] || interpretations.unknown;
}

/**
 * Shows interpretation in a modal
 */
function showInterpretationModal(chartId, interpretation, chartContainer) {
    // Remove existing modal
    const existing = document.getElementById('agent-interpretation-modal');
    if (existing) existing.remove();

    const modal = createElement('div', {
        id: 'agent-interpretation-modal',
        className: 'agent-interpretation-modal'
    });

    modal.innerHTML = `
        <div class="agent-modal-content">
            <div class="agent-modal-header">
                <span class="agent-modal-icon">💡</span>
                <span class="agent-modal-title">Chart Interpretation</span>
                <button class="agent-modal-close">✕</button>
            </div>
            <div class="agent-modal-body">
                <p>${interpretation}</p>
            </div>
            <div class="agent-modal-footer">
                <button class="agent-btn agent-btn-secondary" id="copy-interpretation">📋 Copy</button>
                <button class="agent-btn agent-btn-primary" id="close-interpretation">Got it!</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Add event listeners
    modal.querySelector('.agent-modal-close').addEventListener('click', () => modal.remove());
    modal.querySelector('#close-interpretation').addEventListener('click', () => modal.remove());
    modal.querySelector('#copy-interpretation').addEventListener('click', () => {
        navigator.clipboard.writeText(interpretation);
        showToast('📋 Interpretation copied to clipboard!');
    });

    // Animate in
    requestAnimationFrame(() => modal.classList.add('agent-modal-visible'));
}

/**
 * Polishes the chart (applies visual improvements)
 */
function polishChart(chartId, chartContainer) {
    showToast('✨ Polishing chart...');

    // Add polish effects
    chartContainer.classList.add('agent-chart-polished');

    // Enhance SVG if present
    const svg = chartContainer.querySelector('svg');
    if (svg) {
        // Add subtle shadow
        svg.style.filter = 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))';

        // Enhance colors
        const elements = svg.querySelectorAll('rect, circle, path');
        elements.forEach(el => {
            el.style.transition = 'all 0.3s ease';
        });
    }

    showToast('✨ Chart polished! Applied subtle enhancements.');
}

/**
 * Provides assistance suggestions for the chart
 */
function assistChart(chartId, chartContainer) {
    showToast('🤖 Generating suggestions...');

    const suggestions = [
        '💡 Try adding color encoding to show another dimension',
        '📊 Consider sorting values for easier comparison',
        '🔍 Filter outliers to focus on the main trend',
        '📈 Add a trend line to highlight patterns',
        '🎨 Use a sequential color scheme for quantitative data'
    ];

    // Pick random suggestions
    const selectedSuggestions = suggestions.sort(() => 0.5 - Math.random()).slice(0, 3);

    // Show suggestions popover
    const suggestionsHtml = selectedSuggestions.map(s => `<li>${s}</li>`).join('');

    const suggestionsPopover = createElement('div', {
        className: 'agent-suggestions-popover'
    });

    suggestionsPopover.innerHTML = `
        <div class="agent-suggestions-header">🤖 Suggestions</div>
        <ul class="agent-suggestions-list">${suggestionsHtml}</ul>
        <button class="agent-suggestions-close">Got it!</button>
    `;

    chartContainer.appendChild(suggestionsPopover);

    suggestionsPopover.querySelector('.agent-suggestions-close').addEventListener('click', () => {
        suggestionsPopover.remove();
    });

    requestAnimationFrame(() => suggestionsPopover.classList.add('visible'));

    // Auto-remove after 10 seconds
    setTimeout(() => {
        if (suggestionsPopover.parentElement) {
            suggestionsPopover.remove();
        }
    }, 10000);
}

/**
 * Exports the chart
 */
function exportChart(chartId, chartContainer) {
    showToast('📤 Preparing export...');

    const svg = chartContainer.querySelector('svg');
    const canvas = chartContainer.querySelector('canvas');

    if (svg) {
        // Export SVG
        const svgData = new XMLSerializer().serializeToString(svg);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);

        const downloadLink = document.createElement('a');
        downloadLink.href = svgUrl;
        downloadLink.download = `chart-${chartId}.svg`;
        downloadLink.click();

        URL.revokeObjectURL(svgUrl);
        showToast('📤 Chart exported as SVG!');
    } else if (canvas) {
        // Export Canvas as PNG
        const dataUrl = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = dataUrl;
        downloadLink.download = `chart-${chartId}.png`;
        downloadLink.click();

        showToast('📤 Chart exported as PNG!');
    } else {
        showToast('⚠️ No exportable chart element found');
    }
}

// =============================================================================
// GLOBAL EVENT HANDLERS
// =============================================================================

// Close popover when clicking outside
document.addEventListener('click', (e) => {
    if (ChartAssistState.activePopover && 
        !e.target.closest('.agent-chart-assist-wrapper') &&
        !e.target.closest('.agent-assist-popover')) {
        closeAssistPopover();
    }
});
