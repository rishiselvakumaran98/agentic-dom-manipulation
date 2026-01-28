/**
 * Voyager Agent - State Management Module
 * Centralized state for all agent features
 */

var AgentState = {
    // Theatre Mode
    theatreModeActive: false,
    simpleViewActive: false,
    
    // Ghost Preview
    ghostModeActive: false,
    ghostCanvas: null,
    animationFrame: null,
    lastHoverWasField: false,
    lastHoveredField: null,
    
    // Filter Focus
    filterFocusActive: false,
    
    // AI/API
    apiKeyConfigured: false,
    
    // Autofill
    autofillInstances: new Map(), // chartId -> {textarea, context}
    
    // Timed Spotlight
    activeSpotlight: null,
    spotlightTimeout: null
};
