/**
 * Voyager Agent - UI Components Module
 * Reusable UI components and helpers
 */

// =============================================================================
// TOAST NOTIFICATIONS
// =============================================================================

/**
 * Shows a toast notification at the bottom of the screen
 */
function showToast(message, duration = 3000) {
    // Remove existing toast if present
    const existing = document.querySelector('.agent-toast');
    if (existing) existing.remove();

    const toast = createElement('div', {
        className: 'agent-toast'
    }, message);

    document.body.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('agent-toast-visible');
    });

    // Auto-remove after duration
    setTimeout(() => {
        toast.classList.remove('agent-toast-visible');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// =============================================================================
// BUTTON HELPERS
// =============================================================================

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
// SECTION BUILDERS
// =============================================================================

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

// =============================================================================
// DRAGGABLE PANEL
// =============================================================================

/**
 * Makes an element draggable by its handle
 */
function makeDraggable(element, handle) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;

    handle.style.cursor = 'move';

    handle.onmousedown = dragMouseDown;

    function dragMouseDown(e) {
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

        element.style.top = (element.offsetTop - pos2) + "px";
        element.style.left = (element.offsetLeft - pos1) + "px";
        element.style.right = 'auto';
        element.style.bottom = 'auto';
    }

    function closeDragElement() {
        document.onmouseup = null;
        document.onmousemove = null;
    }
}
