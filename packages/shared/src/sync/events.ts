/**
 * Sync/webhook event names.
 *
 * These are the events the panel broadcasts to external apps over the local
 * WebSocket server and to configured webhook URLs. Keep the strings stable —
 * they cross the panel/external-app boundary.
 */

export const SYNC_EVENTS = {
    exportStarted: 'export.started',
    exportProgress: 'export.progress',
    exportDone: 'export.done',
    exportError: 'export.error',
    storyboardReady: 'storyboard.ready',
    projectUpdated: 'project.updated',
    settingsChanged: 'settings.changed',
} as const;
