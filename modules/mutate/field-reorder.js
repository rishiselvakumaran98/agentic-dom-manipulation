/**
 * Voyager Agent - Field Reorder Module  
 * FLIP animation for predictive reordering of field lists
 * Enhanced to prioritize unused fields
 */

// =============================================================================
// FIELD USAGE TRACKING
// =============================================================================

/**
 * Tracks which fields have been used in the current session
 */
var FieldUsageTracker = {
    usedFields: new Set(),
    
    markAsUsed(fieldName) {
        this.usedFields.add(fieldName.toLowerCase().trim());
    },
    
    isUsed(fieldName) {
        return this.usedFields.has(fieldName.toLowerCase().trim());
    },
    
    reset() {
        this.usedFields.clear();
    },
    
    getUnusedFields(allFields) {
        return allFields.filter(field => {
            const name = (field.textContent || '').toLowerCase().trim();
            return !this.isUsed(name);
        });
    }
};

// =============================================================================
// FIELD REORDERING WITH FLIP ANIMATION
// =============================================================================

/**
 * Reorders fields to prioritize unused ones at the top
 * Unused fields are moved to the top of the list with FLIP animation
 */
function reorderFieldsByUsage() {
    agentLog('Reordering fields by usage (unused first)');
    
    const fieldItems = safeQueryAll(DOM_TARGETS.FIELD_ITEMS);
    
    if (fieldItems.length === 0) {
        showToast('❌ No field items found!');
        return;
    }
    
    // Separate unused and used fields
    const unusedFields = [];
    const usedFields = [];
    
    fieldItems.forEach(field => {
        const name = (field.textContent || '').toLowerCase().trim();
        // Check if field is in encoding shelves or has been dragged
        const isUsed = isFieldCurrentlyUsed(field);
        
        if (isUsed) {
            usedFields.push(field);
            FieldUsageTracker.markAsUsed(name);
        } else {
            unusedFields.push(field);
        }
    });
    
    agentLog(`Found ${unusedFields.length} unused, ${usedFields.length} used fields`);
    
    if (unusedFields.length === 0) {
        showToast('All fields are currently in use! 🎉');
        return;
    }
    
    // Reorder: unused fields first
    const parent = fieldItems[0].parentNode;
    if (!parent) {
        showToast('Cannot determine parent container');
        return;
    }
    
    // Perform FLIP animation for all items
    performBulkFLIP(Array.from(fieldItems), unusedFields, parent);
    
    showToast(`🧲 Prioritized ${unusedFields.length} unused fields to top!`);
}

/**
 * Checks if a field is currently being used in encoding shelves
 */
function isFieldCurrentlyUsed(fieldElement) {
    const fieldName = (fieldElement.textContent || '').toLowerCase().trim()
        .replace(/^[▸▾►▼\s]+/, ''); // Remove icons
    
    // Check encoding shelves for this field name
    const encodingShelves = safeQueryAll(DOM_TARGETS.SHELF_CONTAINER);
    
    for (const shelf of encodingShelves) {
        const shelfText = (shelf.innerText || '').toLowerCase();
        if (shelfText.includes(fieldName)) {
            return true;
        }
    }
    
    // Also check tracked usage
    return FieldUsageTracker.isUsed(fieldName);
}

/**
 * Performs bulk FLIP animation to reorder multiple fields
 */
function performBulkFLIP(allItems, itemsToMoveTop, parent) {
    // FIRST: Record initial positions
    const firstPositions = new Map();
    allItems.forEach(item => {
        firstPositions.set(item, item.getBoundingClientRect());
    });
    
    agentLog('Bulk FLIP - First positions recorded');
    
    // LAST: Move unused items to top (in reverse order to maintain relative order)
    itemsToMoveTop.reverse().forEach(item => {
        parent.prepend(item);
    });
    
    // Record final positions
    const lastPositions = new Map();
    allItems.forEach(item => {
        lastPositions.set(item, item.getBoundingClientRect());
    });
    
    // INVERT & PLAY: Apply animation
    allItems.forEach(item => {
        const first = firstPositions.get(item);
        const last = lastPositions.get(item);
        
        if (first && last) {
            const deltaY = first.top - last.top;
            const deltaX = first.left - last.left;
            
            if (deltaY !== 0 || deltaX !== 0) {
                item.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
                item.style.transition = 'none';
            }
        }
    });
    
    // Force reflow
    void parent.offsetHeight;
    
    // PLAY: Animate to final positions
    requestAnimationFrame(() => {
        allItems.forEach(item => {
            item.style.transform = '';
            item.classList.add('agent-flip-animate');
        });
        
        // Highlight reordered items
        itemsToMoveTop.forEach(item => {
            item.classList.add('agent-flip-highlight');
            item.classList.add('agent-unused-field');
        });
        
        // Cleanup after animation
        setTimeout(() => {
            allItems.forEach(item => {
                item.classList.remove('agent-flip-animate');
            });
            setTimeout(() => {
                itemsToMoveTop.forEach(item => {
                    item.classList.remove('agent-flip-highlight');
                });
            }, 2000); // Keep highlight longer
        }, 700);
    });
}

/**
 * Runs FLIP animation to reorder a field to the top
 * @param {string} fieldName - Name of field to move to top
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

    // Get all siblings
    const siblings = Array.from(parent.children);

    performFLIP(siblings, targetField);
    showToast(`🧲 Moved "${targetField.textContent.trim()}" to top`);
}

/**
 * Performs the FLIP animation on a generic list of elements
 * FLIP = First, Last, Invert, Play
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
}
