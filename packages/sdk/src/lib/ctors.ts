import { globalScope } from '@tochii/cep-shared';

import type { AeConstructors } from './layers.js';

/**
 * The AE constructor globals used by {@link getLayerKind}. Read lazily from the
 * host global scope so tests can run without After Effects (they pass their own
 * constructors directly to the pure functions).
 */
export function globalConstructors(): AeConstructors {
    const scope = globalScope() as AeConstructors;
    return {
        CompItem: scope.CompItem,
        FolderItem: scope.FolderItem,
        ShapeLayer: scope.ShapeLayer,
        TextLayer: scope.TextLayer,
        CameraLayer: scope.CameraLayer,
        LightLayer: scope.LightLayer,
        FootageItem: scope.FootageItem,
        SolidSource: scope.SolidSource,
        PlaceholderSource: scope.PlaceholderSource,
        FileSource: scope.FileSource,
    };
}
