/**
 * Layer / project-item classification.
 *
 * The AE DOM exposes layer and source types only through `instanceof` against
 * global constructors. To keep this module pure and unit-testable the caller
 * passes the constructors in; feature modules build them from the host, tests
 * from a mock DOM.
 */

/** The layer-type tokens After Effects layers are classified into. */
export const LAYER_KINDS = [
    'Composition',
    'Shape',
    'Text',
    'NullLayer',
    'Adjustment',
    'Camera',
    'Light',
    'Solid',
    'Placeholder',
    'Image',
    'Video',
    'Sequence',
    '3D',
    'Audio',
    'Vector',
    'Script',
    'JSON',
    'mgJSON',
    'CSV',
    'TXT',
    'Unknown',
] as const;

/** A layer kind, widened with `Unknown` for unclassifiable sources. */
export type LayerKind = (typeof LAYER_KINDS)[number];

export interface AeConstructors {
    CompItem: typeof CompItem;
    FolderItem: typeof FolderItem;
    ShapeLayer: typeof ShapeLayer;
    TextLayer: typeof TextLayer;
    CameraLayer: typeof CameraLayer;
    LightLayer: typeof LightLayer;
    FootageItem: typeof FootageItem;
    SolidSource: typeof SolidSource;
    PlaceholderSource: typeof PlaceholderSource;
    FileSource: typeof FileSource;
}

const IMAGE_EXT =
    '(bmp|bw|cin|cr2|crw|dcr|dng|dib|dpx|eps|erf|exr|hdr|icb|iff|jpe|jpeg|jpg|mos|mrw|nef|orf|pbm|pef|pct|pcx|pdf|pic|pict|png|ps|pxr|raf|raw|rgb|rgbe|rla|rle|rpf|sgi|srf|tdi|tga|tif|tiff|vda|vst|x3f|xyze)';
const VIDEO_EXT =
    '(crm|mfx|mov|3gpp|3gp|3g2|amc|flv|f4v|m2ts|mpg|mpe|mpa|mpv|mod|mp2|m2v|m2a|m2t|mp4|m4v|omf|avi|wmv|wma)';

/** `str` like `1234.Composition` → `Composition`. */
export function layerTypeSplit(str: string): string {
    return str.split('.')[1];
}

/** Extract a file's extension. */
export function fileExt(file: { name: string }): string {
    return file.name.replace(/^.*\./, '');
}

/** Extract a file's name without its extension. */
export function fileName(file: { name: string }): string {
    return file.name.replace(/.[^.]+$/, '');
}

function isFunction(value: unknown, ctor: Function): boolean {
    return typeof ctor === 'function' && value instanceof (ctor as new () => object);
}

/** The bare layer kind, e.g. `Image`, `Shape`, `Composition`. */
export function getLayerKind(layerItem: AVLayer, ctors: AeConstructors): LayerKind {
    if (layerItem.source instanceof ctors.CompItem) return 'Composition';
    if (layerItem instanceof ctors.ShapeLayer) return 'Shape';
    if (layerItem instanceof ctors.TextLayer) return 'Text';
    if (layerItem.nullLayer) return 'NullLayer';
    if (layerItem.adjustmentLayer) return 'Adjustment';
    if (layerItem instanceof ctors.CameraLayer) return 'Camera';
    if (layerItem instanceof ctors.LightLayer) return 'Light';
    if (layerItem.source.mainSource instanceof ctors.SolidSource) return 'Solid';
    if (layerItem.source instanceof ctors.PlaceholderSource) return 'Placeholder';

    const ext = fileExt(layerItem.source.mainSource.file);

    if (layerItem.source instanceof ctors.FootageItem && layerItem.hasVideo) {
        if (layerItem.source.mainSource.isStill && !layerItem.hasAudio) {
            if (ext.match(new RegExp(IMAGE_EXT, 'i'))) return 'Image';
        }
        if (!layerItem.source.mainSource.isStill && layerItem.hasAudio) {
            if (ext.match(new RegExp(VIDEO_EXT, 'i'))) return 'Video';
        }
    }
    if (layerItem.source.mainSource instanceof ctors.FileSource) {
        if (ext.match(/(gif|jpg|png|psd|tif|tiff)/i)) return 'Sequence';
        if (ext.match(/(obj|stl|fbx|collada|3ds|iges|step|vrml|x3d|c4d)/i)) return '3D';
        if (ext.match(/(mp3|wav|ogg|aif|aiff|aac|m4a)/i)) return 'Audio';
        if (ext.match(/(ai|svg)/i)) return 'Vector';
        if (ext.match(/(jsx)/i)) return 'Script';
        if (ext.match(/(json)/i)) return 'JSON';
        if (ext.match(/(mgjson)/i)) return 'mgJSON';
        if (ext.match(/(csv)/i)) return 'CSV';
        if (ext.match(/(tsv|txt)/i)) return 'TXT';
    }
    return 'Unknown';
}

/** The legacy `${compId}.${kind}` layer type string. */
export function getLayerType(layerItem: AVLayer, ctors: AeConstructors): string {
    return layerItem.containingComp.id + '.' + getLayerKind(layerItem, ctors);
}

/** The bare project-item kind (folders/comps included). */
export function getItemKind(_item: unknown, ctors: AeConstructors): string {
    if (isFunction(_item, ctors.FolderItem)) return 'Folder';
    if (isFunction(_item, ctors.CompItem)) return 'Composition';
    if (isFunction(_item, ctors.ShapeLayer)) return 'Shape';
    if (isFunction(_item, ctors.TextLayer)) return 'Text';
    const item = _item as { nullLayer?: boolean; adjustmentLayer?: boolean; mainSource?: object };
    if (item.nullLayer) return 'NullLayer';
    if (item.adjustmentLayer) return 'Adjustment';
    if (isFunction(_item, ctors.CameraLayer)) return 'Camera';
    if (isFunction(_item, ctors.LightLayer)) return 'Light';
    if (item.mainSource instanceof ctors.SolidSource) return 'Solid';
    if (isFunction(_item, ctors.PlaceholderSource)) return 'Placeholder';
    return 'Footage';
}
