/**
 * Voyager Agent - Field Tooltips Module
 * Adds hover explanations to data field items
 * Enhanced with comprehensive field explanations and smart detection
 */

// =============================================================================
// TOOLTIP CONFIGURATION
// =============================================================================

// Predefined explanations for common field types
var FIELD_EXPLANATIONS = {
    // Quantitative fields
    'count': 'Number of records matching this category. Use for bar charts to show frequency.',
    'sum': 'Total sum of all values in this field. Useful for aggregate calculations.',
    'average': 'Mean value across all records. Good for understanding central tendency.',
    'mean': 'Average value of this quantitative field. Equivalent to average.',
    'median': 'Middle value when data is sorted. Less affected by outliers than mean.',
    'min': 'Smallest value in the dataset. Useful for range analysis.',
    'max': 'Largest value in the dataset. Useful for range analysis.',

    // Temporal
    'year': 'Temporal field representing calendar year. Drag to X-axis for trends.',
    'month': 'Temporal field representing month of year. Shows seasonal patterns.',
    'date': 'Full date timestamp. Can be binned by year, month, or day.',
    'time': 'Time component of datetime. Useful for intra-day analysis.',
    'quarter': 'Fiscal/calendar quarter (Q1-Q4). Good for business reporting.',
    'week': 'Week number of the year. Shows weekly patterns.',

    // Categorical
    'origin': 'Categorical field indicating source or category. Use for grouping/coloring.',
    'name': 'Identifier or label field. Often used for tooltips or filtering.',
    'type': 'Classification or category field. Good for color encoding.',
    'category': 'Categorical grouping field. Use for faceting or color.',
    'region': 'Geographic region identifier. Use for maps or grouping.',
    'status': 'Status indicator field. Good for filtering or coloring.',

    // Auto-specific (car dataset)
    'cylinders': 'Number of engine cylinders (4, 6, 8). Ordinal measure of engine size.',
    'horsepower': 'Engine power output (hp). Higher = more powerful vehicle.',
    'mpg': 'Miles per gallon - fuel efficiency. Higher = more efficient.',
    'acceleration': 'Time to reach 60mph (seconds). Lower = faster acceleration.',
    'displacement': 'Engine displacement volume (cubic inches). Related to power.',
    'weight_in_lbs': 'Vehicle weight in pounds. Affects fuel efficiency.',

    // Common data types
    'id': 'Unique identifier for each record. Rarely used in visualizations.',
    'price': 'Monetary value. Use for Y-axis in financial charts.',
    'cost': 'Cost or expense value. Good for comparison charts.',
    'revenue': 'Revenue or income value. Often plotted over time.',
    'quantity': 'Count or amount. Use for bar charts or scatter plots.',
    'percentage': 'Percentage value (0-100). Consider for pie charts.',
    'ratio': 'Ratio or proportion value. Good for scatter plots.',
    'score': 'Score or rating value. Use for rankings or distributions.',
    'rating': 'Rating scale value. Often ordinal (1-5 stars).',

    // Wildcards (Voyager specific)
    'quantitative': '🔢 Auto-explore all numeric fields. Voyager will suggest charts.',
    'nominal': '🏷️ Auto-explore all categorical fields. Voyager will suggest groupings.',
    'temporal': '📅 Auto-explore all date/time fields. Voyager will suggest trends.',
    'ordinal': '📊 Auto-explore ordered categorical fields. Voyager will preserve order.'
};

// Field type indicators for smart detection
var FIELD_TYPE_PATTERNS = {
    quantitative: [/\d/, /count/i, /sum/i, /avg/i, /mean/i, /total/i, /amount/i, /price/i, /cost/i],
    temporal: [/date/i, /time/i, /year/i, /month/i, /day/i, /week/i, /quarter/i],
    nominal: [/name/i, /category/i, /type/i, /status/i, /origin/i, /region/i],
    ordinal: [/rating/i, /level/i, /grade/i, /rank/i, /priority/i]
};

// =============================================================================
// TOOLTIP INJECTION
// =============================================================================

/**
 * Injects tooltips for all data fields with enhanced explanations
 */
function injectTooltips() {
    const fields = safeQueryAll(DOM_TARGETS.FIELD_ITEMS);

    if (fields.length === 0) {
        showToast('❌ No fields found to add tooltips');
        return;
    }

    let tooltipCount = 0;

    fields.forEach((field, index) => {
        // Skip if already has tooltip
        if (field.dataset.hasTooltip === 'true') return;

        const fieldName = field.textContent.trim().toLowerCase();
        const explanation = getExplanation(fieldName);
        const fieldType = detectFieldType(fieldName);

        // Create tooltip element with type indicator
        const tooltip = createEnhancedTooltipElement(explanation, fieldType);

        // Position tooltip container
        field.style.position = 'relative';
        field.appendChild(tooltip);

        // Mark as having tooltip
        field.dataset.hasTooltip = 'true';

        // Add type indicator class
        if (fieldType) {
            field.classList.add(`agent-field-${fieldType}`);
        }

        tooltipCount++;
    });

    showToast(`💬 Added ${tooltipCount} tooltips! Hover over fields to see explanations.`);
    updateButtonText('Add Tooltips', `✓ ${tooltipCount} Tooltips Active`);
}

/**
 * Removes all tooltips
 */
function removeTooltips() {
    const tooltips = document.querySelectorAll('.agent-field-tooltip');
    tooltips.forEach(tooltip => tooltip.remove());

    const fields = safeQueryAll(DOM_TARGETS.FIELD_ITEMS);
    fields.forEach(field => {
        delete field.dataset.hasTooltip;
        // Remove type classes
        field.classList.remove('agent-field-quantitative', 'agent-field-temporal', 
            'agent-field-nominal', 'agent-field-ordinal');
    });

    showToast('Tooltips removed');
    updateButtonText(`✓ ${tooltips.length} Tooltips Active`, 'Add Tooltips');
}

// =============================================================================
// EXPLANATION GENERATION
// =============================================================================

/**
 * Gets explanation for field, with fallback to AI or generic
 */
function getExplanation(fieldName) {
    const normalized = fieldName.toLowerCase().trim();

    // Check predefined explanations
    for (const [key, explanation] of Object.entries(FIELD_EXPLANATIONS)) {
        if (normalized.includes(key)) {
            return explanation;
        }
    }

    // Fallback: Generic explanation based on pattern recognition
    if (normalized.includes('_id') || normalized === 'id') {
        return 'Unique identifier for each record. Rarely used in visualizations.';
    }

    if (normalized.includes('price') || normalized.includes('cost')) {
        return 'Monetary value or pricing information. Good for Y-axis in charts.';
    }

    if (normalized.includes('date') || normalized.includes('time')) {
        return 'Temporal information - date or time. Drag to X-axis for trends.';
    }

    // Ultimate fallback
    return `Data field: ${fieldName} - Drag to encoding shelf to visualize`;
}

/**
 * Detects the type of field based on name patterns
 */
function detectFieldType(fieldName) {
    const normalized = fieldName.toLowerCase().trim();
    
    for (const [type, patterns] of Object.entries(FIELD_TYPE_PATTERNS)) {
        for (const pattern of patterns) {
            if (pattern instanceof RegExp) {
                if (pattern.test(normalized)) return type;
            } else if (normalized.includes(pattern)) {
                return type;
            }
        }
    }
    
    return null;
}

// =============================================================================
// TOOLTIP UI CREATION
// =============================================================================

/**
 * Creates a tooltip DOM element (basic version)
 */
function createTooltipElement(text) {
    const tooltip = createElement('div', {
        className: 'agent-field-tooltip'
    }, text);

    return tooltip;
}

/**
 * Creates an enhanced tooltip with type indicator
 */
function createEnhancedTooltipElement(text, fieldType) {
    const typeIcons = {
        quantitative: '🔢',
        temporal: '📅',
        nominal: '🏷️',
        ordinal: '📊'
    };
    
    const typeLabels = {
        quantitative: 'Quantitative',
        temporal: 'Temporal',
        nominal: 'Categorical',
        ordinal: 'Ordinal'
    };
    
    const icon = typeIcons[fieldType] || '📋';
    const label = typeLabels[fieldType] || 'Field';
    
    const tooltip = createElement('div', {
        className: 'agent-field-tooltip agent-tooltip-enhanced'
    });
    
    tooltip.innerHTML = `
        <div class="agent-tooltip-header">
            <span class="agent-tooltip-icon">${icon}</span>
            <span class="agent-tooltip-type">${label}</span>
        </div>
        <div class="agent-tooltip-text">${text}</div>
    `;
    
    return tooltip;
}
