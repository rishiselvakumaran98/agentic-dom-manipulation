/**
 * Voyager Agent - Autofill Module
 * AI-powered text completion for chart descriptions
 */


/**
 * Suggestion patterns for text completion
 */
var SUGGESTION_PATTERNS = {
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
