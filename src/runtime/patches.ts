/**
 * CEP/browser integration patches.
 *
 * The CEP shell is a Chromium (as old as 37) with a few rough edges: a file
 * dropped on the panel replaces the page, and Backspace (or Cmd/Ctrl+[ / ])
 * navigates history. These guards keep the panel from doing either. Effects are
 * skipped under SSR/tests, where `document` is absent.
 */

function isEditable(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    if (!el?.tagName) return false;
    const tag = el.tagName.toLowerCase();
    return (
        tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable === true
    );
}

/** Walk up to the nearest ancestor carrying `title`/`data-tooltip` (no `closest` on CEP 5). */
function closestTitleTarget(node: EventTarget | null): HTMLElement | null {
    let el = node as HTMLElement | null;
    while (el?.hasAttribute) {
        if (el.hasAttribute('title') || el.hasAttribute('data-tooltip')) return el;
        el = el.parentElement;
    }
    return null;
}

/**
 * Give every element that uses the native `title` attribute a styled tooltip:
 * on hover/focus the `title` is moved to `data-tooltip` (suppressing Chromium's
 * unstyled native tooltip) and the host CSS renders it like a tooltip component.
 * Restored on leave so the attribute survives re-renders.
 */
function installNativeTooltips(doc: Document): void {
    const show = (event: Event) => {
        const el = closestTitleTarget(event.target);
        if (!el || el.hasAttribute('data-tooltip-managed')) return;
        const title = el.getAttribute('title');
        if (title) {
            el.setAttribute('data-tooltip', title);
            el.removeAttribute('title');
        }
    };
    const hide = (event: Event) => {
        const el = closestTitleTarget(event.target);
        if (!el || el.hasAttribute('data-tooltip-managed')) return;
        const tip = el.getAttribute('data-tooltip');
        if (tip) {
            el.setAttribute('title', tip);
            el.removeAttribute('data-tooltip');
        }
    };
    doc.addEventListener('mouseover', show, true);
    doc.addEventListener('focusin', show, true);
    doc.addEventListener('mouseout', hide, true);
    doc.addEventListener('focusout', hide, true);
}

export interface CepPatchesOptions {
    /**
     * Give every `title` element a styled tooltip. Set `false` for tiny panels
     * (e.g. the launcher) where the positioned overlay is clipped offscreen and
     * the OS-native `title` tooltip is preferable.
     */
    nativeTooltips?: boolean;
}

/** Disable file-drop navigation and Backspace / Cmd+[ / ] history navigation. */
export function applyCepPatches(
    doc: Document | undefined = typeof document === 'undefined' ? undefined : document,
    options: CepPatchesOptions = {}
): void {
    if (!doc) return;

    const prevent = (event: Event) => event.preventDefault();
    doc.addEventListener('dragover', prevent, false);
    doc.addEventListener('drop', prevent, false);
    // Legacy panels disable the context menu entirely.
    doc.addEventListener('contextmenu', prevent, false);

    if (options.nativeTooltips !== false) installNativeTooltips(doc);

    doc.addEventListener(
        'keydown',
        event => {
            const keyEvent = event as KeyboardEvent;
            if (keyEvent.key === 'Backspace' && !isEditable(keyEvent.target)) {
                keyEvent.preventDefault();
                return;
            }
            const command = keyEvent.metaKey || keyEvent.ctrlKey;
            if (command && (keyEvent.key === '[' || keyEvent.key === ']')) {
                keyEvent.preventDefault();
            }
        },
        false
    );
}
