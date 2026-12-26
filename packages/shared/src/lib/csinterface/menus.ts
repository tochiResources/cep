/** Panel flyout + context menu helpers. */

import type { ContextMenu } from '../../types/csinterface.js';
import { CS_EVENTS } from './constants.js';
import { getHostCapabilities } from './environment.js';
import { addEventListener, removeEventListener } from './events.js';
import { adobeCep } from './runtime.js';

/** Set the panel flyout menu from an XML string. */
export function setPanelFlyoutMenu(menuXml: string): void {
    adobeCep()?.invokeSync('setPanelFlyoutMenu', menuXml);
}

/** Enable/check a flyout menu item. Returns false when unsupported. */
export function updatePanelMenuItem(label: string, enabled: boolean, checked: boolean): boolean {
    const runtime = adobeCep();
    if (!runtime || !getHostCapabilities()?.EXTENDED_PANEL_MENU) return false;
    return Boolean(
        runtime.invokeSync(
            'updatePanelMenuItem',
            JSON.stringify({ menuItemLabel: label, enabled, checked })
        )
    );
}

/** Set the panel context menu (JSON form). */
export function setContextMenu(menu: ContextMenu, callback: (clickedId: string) => void): void {
    adobeCep()?.invokeAsync('setContextMenuByJSON', JSON.stringify(menu), callback);
}

/** Listen for flyout-menu clicks (`{ menuId, menuName }`). */
export function onFlyoutMenuClicked(
    callback: (item: { menuId?: string; menuName?: string }) => void
): () => void {
    const handler = (event: unknown) => {
        const data = (event as { data?: unknown }).data;
        if (typeof data === 'string') {
            try {
                // Some builds deliver a garbled string that must be normalized first.
                callback(JSON.parse(data.replace(/\$/g, '').replace(/=2/g, ':')));
                return;
            } catch {
                /* fall through */
            }
        }
        callback((data ?? {}) as { menuId?: string; menuName?: string });
    };
    addEventListener(CS_EVENTS.flyoutMenuClicked, handler);
    return () => removeEventListener(CS_EVENTS.flyoutMenuClicked, handler);
}
