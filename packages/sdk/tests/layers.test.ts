import { describe, expect, it } from 'vitest';

import {
    type AeConstructors,
    fileExt,
    fileName,
    getItemKind,
    getLayerKind,
    getLayerType,
    layerTypeSplit,
} from '../src/index.js';

/* ---- AE constructor stand-ins (so `instanceof` works) ---- */

class CompItem {}
class FolderItem {}
class ShapeLayer {}
class TextLayer {}
class CameraLayer {}
class LightLayer {}
class FootageItem {}
class SolidSource {}
class PlaceholderSource {}
class FileSource {}

const ctors = {
    CompItem,
    FolderItem,
    ShapeLayer,
    TextLayer,
    CameraLayer,
    LightLayer,
    FootageItem,
    SolidSource,
    PlaceholderSource,
    FileSource,
} as unknown as AeConstructors;

function imageSource(name: string): any {
    const source = new FootageItem() as any;
    const mainSource = new FileSource() as any;
    mainSource.file = { name, fsName: 'D:/project/' + name };
    mainSource.isStill = true;
    source.mainSource = mainSource;
    return source;
}

describe('layers · string helpers', () => {
    it('splits layer type strings', () => {
        expect(layerTypeSplit('1234.Composition')).toBe('Composition');
    });

    it('extracts file extensions and names', () => {
        expect(fileExt({ name: 'sprite.png' })).toBe('png');
        expect(fileName({ name: 'sprite.png' })).toBe('sprite');
    });
});

describe('layers · classification', () => {
    it('classifies an image layer', () => {
        const layer = { source: imageSource('sprite.png'), hasVideo: true, hasAudio: false };
        expect(getLayerKind(layer as any, ctors)).toBe('Image');
    });

    it('classifies shape/text/camera/solid layers', () => {
        const shape = Object.assign(new ShapeLayer(), { source: imageSource('x.png') });
        expect(getLayerKind(shape as any, ctors)).toBe('Shape');
        const text = Object.assign(new TextLayer(), { source: imageSource('x.png') });
        expect(getLayerKind(text as any, ctors)).toBe('Text');
        const camera = Object.assign(new CameraLayer(), { source: imageSource('x.png') });
        expect(getLayerKind(camera as any, ctors)).toBe('Camera');
        const solid = {
            source: Object.assign(new FootageItem(), {
                mainSource: Object.assign(new SolidSource(), {}),
            }),
        };
        expect(getLayerKind(solid as any, ctors)).toBe('Solid');
    });

    it('classifies an audio sequence', () => {
        const mainSource = Object.assign(new FileSource(), {
            file: { name: 'track.wav', fsName: 'D:/track.wav' },
            isStill: false,
        });
        const layer = {
            source: Object.assign(new FootageItem(), { mainSource }),
            hasVideo: false,
            hasAudio: true,
        };
        expect(getLayerKind(layer as any, ctors)).toBe('Audio');
    });

    it('builds the legacy layer type string', () => {
        const layer = {
            source: imageSource('sprite.png'),
            hasVideo: true,
            hasAudio: false,
            containingComp: { id: 7 },
        };
        expect(getLayerType(layer as any, ctors)).toBe('7.Image');
    });
});

describe('layers · project items', () => {
    it('classifies folders, comps and footage', () => {
        expect(getItemKind(new FolderItem(), ctors)).toBe('Folder');
        expect(getItemKind(new CompItem(), ctors)).toBe('Composition');
        expect(getItemKind({}, ctors)).toBe('Footage');
    });
});
