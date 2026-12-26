/**
 * After Effects version detection.
 *
 * Reads the running host's `app.version`; feature-gate resolution against a
 * capability dataset lives with the consumer (e.g. `@tochii/aetoosb-core`).
 */

import { getHost } from './host.js';

/** The running After Effects version string (`app.version`), or `''`. */
export function readAeVersion(): string {
    const application = getHost().app;
    return application && application.version ? application.version : '';
}
