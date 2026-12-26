/**
 * Mock After Effects DOM + host for the JSX unit tests.
 *
 * Builds just enough of the ExtendScript/AE object model to exercise the ported
 * pure logic and the export/analyze/settings feature modules without After
 * Effects.
 */

import { setHost } from '../src/lib/host.js';
import type { Host, HostFile, HostFolder } from '../src/types/host.js';

/* ---- AE constructor stand-ins (so `instanceof` works) ---- */

export class CompItem {}
export class FolderItem {}
export class ShapeLayer {}
export class TextLayer {}
export class CameraLayer {}
export class LightLayer {}
export class FootageItem {}
export class SolidSource {}
export class PlaceholderSource {}
export class FileSource {}
export class MarkerValue {
    comment: string;
    label = 0;
    chapter = '';
    constructor(comment: string) {
        this.comment = comment;
    }
}

export const mockConstructors = {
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
};

/* ---- mock property ---- */

export interface MockEase {
    speed: number;
    influence: number;
}

export interface MockKey {
    time: number;
    value: any;
    inInterp?: number;
    outInterp?: number;
    inEase?: MockEase;
    outEase?: MockEase;
}

export interface MockProp {
    name: string;
    matchName: string;
    propertyValueType: number;
    numKeys: number;
    value: any;
    dimensionsSeparated?: boolean;
    keyTime(index: number): number;
    keyValue(index: number): any;
    keyInInterpolationType(index: number): number;
    keyOutInterpolationType(index: number): number;
    keyInTemporalEase(index: number): MockEase[];
    keyOutTemporalEase(index: number): MockEase[];
    keyInSpatialTangent(index: number): MockEase[];
    keyOutSpatialTangent(index: number): MockEase[];
    addKey(time: number): number;
    removeKey(index: number): void;
    setValueAtKey(index: number, value: any): void;
    setInterpolationTypeAtKey(index: number, type: number): void;
}

export function mockProp(
    value: any,
    options: {
        name?: string;
        matchName?: string;
        propertyValueType?: number;
        keys?: MockKey[];
        dimensionsSeparated?: boolean;
    } = {}
): MockProp {
    const keys = options.keys ? options.keys.slice() : [];
    const prop: MockProp = {
        name: options.name ?? 'prop',
        matchName: options.matchName ?? 'ADBE Test',
        propertyValueType: options.propertyValueType ?? 6416,
        dimensionsSeparated: options.dimensionsSeparated,
        get numKeys() {
            return keys.length;
        },
        value,
        keyTime: index => keys[index - 1].time,
        keyValue: index => keys[index - 1].value,
        keyInInterpolationType: index => keys[index - 1].inInterp ?? 6613,
        keyOutInterpolationType: index => keys[index - 1].outInterp ?? 6613,
        keyInTemporalEase: index => [keys[index - 1].inEase ?? { speed: 0, influence: 0 }],
        keyOutTemporalEase: index => [keys[index - 1].outEase ?? { speed: 0, influence: 0 }],
        keyInSpatialTangent: index => [keys[index - 1].inEase ?? { speed: 0, influence: 0 }],
        keyOutSpatialTangent: index => [keys[index - 1].outEase ?? { speed: 0, influence: 0 }],
        addKey: time => {
            keys.push({ time, value: 0 });
            return keys.length;
        },
        removeKey: index => {
            keys.splice(index - 1, 1);
        },
        setValueAtKey: (index, newValue) => {
            keys[index - 1].value = newValue;
        },
        setInterpolationTypeAtKey: (index, type) => {
            keys[index - 1].inInterp = type;
            keys[index - 1].outInterp = type;
        },
    };
    return prop;
}

/* ---- mock transform ---- */

export function mockTransform(overrides: { [name: string]: any } = {}): any {
    const props: { [name: string]: any } = {
        anchorPoint: mockProp([0, 0], { name: 'Anchor Point', matchName: 'ADBE Anchor Point' }),
        position: mockProp([0, 0], { name: 'Position', matchName: 'ADBE Position' }),
        scale: mockProp([100, 100], { name: 'Scale', matchName: 'ADBE Scale' }),
        rotation: mockProp(0, {
            name: 'Rotation',
            matchName: 'ADBE Rotate Z',
            propertyValueType: 6417,
        }),
        opacity: mockProp(100, {
            name: 'Opacity',
            matchName: 'ADBE Opacity',
            propertyValueType: 6417,
        }),
        ...overrides,
    };
    const names = Object.keys(props);
    return {
        ...props,
        numProperties: names.length,
        property: (index: number) => props[names[index - 1]],
    };
}

/* ---- mock layer ---- */

export function imageSource(fileName: string): any {
    const source = new FootageItem() as any;
    const mainSource = new FileSource() as any;
    mainSource.file = { name: fileName, fsName: 'D:/project/' + fileName };
    mainSource.isStill = true;
    source.mainSource = mainSource;
    return source;
}

export function solidSource(width: number, height: number, color: number[]): any {
    const source = new SolidSource() as any;
    source.width = width;
    source.height = height;
    source.mainSource = { color };
    return source;
}

export function mockLayer(overrides: { [name: string]: any } = {}): any {
    const markers: any[] = overrides.markers ? overrides.markers.slice() : [];
    const layer: any = {
        index: 1,
        name: 'Layer',
        comment: '',
        enabled: true,
        threeDLayer: false,
        nullLayer: false,
        adjustmentLayer: false,
        solo: false,
        audioEnabled: true,
        blendingMode: 5212,
        inPoint: 0,
        outPoint: 1,
        parent: null,
        width: 100,
        height: 100,
        source: imageSource('image.png'),
        transform: mockTransform(),
        hasVideo: true,
        hasAudio: false,
        marker: {
            numKeys: markers.length,
            keyValue: (index: number) => markers[index - 1],
            setValueAtTime: (_time: number, value: any) => markers.push(value),
            removeKey: (index: number) => markers.splice(index - 1, 1),
        },
        ...overrides,
    };
    return layer;
}

/* ---- mock comp ---- */

export function mockComp(overrides: { [name: string]: any } = {}): any {
    const layers: any[] = overrides.layers ? overrides.layers.slice() : [];
    const comp: any = {
        id: 1,
        name: 'Comp 1',
        width: 1920,
        height: 1080,
        frameRate: 60,
        frameDuration: 1 / 60,
        displayStartTime: 0,
        workAreaStart: 0,
        workAreaDuration: 1,
        time: 0,
        numLayers: layers.length,
        layer: (index: number) => layers[index - 1],
        selectedLayers: [],
        markerProperty: {
            numKeys: 0,
            keyValue: () => ({ comment: '' }),
            setValueAtTime: () => {},
            removeKey: () => {},
        },
        openInViewer: () => {},
        ...overrides,
    };
    layers.forEach((layer, i) => {
        layer.index = i + 1;
        layer.containingComp = comp;
    });
    return comp;
}

/* ---- mock host ---- */

export interface MockHost extends Host {
    files: { [path: string]: string };
}

export function createMockHost(initialFiles: { [path: string]: string } = {}): MockHost {
    const files: { [path: string]: string } = { ...initialFiles };

    function makeFile(path: string): HostFile {
        return {
            get name() {
                return path.replace(/^.*[\\/]/, '');
            },
            get fsName() {
                return path;
            },
            get fullName() {
                return path;
            },
            get path() {
                return path.replace(/[\\/][^\\/]*$/, '');
            },
            get length() {
                return files[path] ? files[path].length : 0;
            },
            get exists() {
                return Object.hasOwn(files, path);
            },
            read: () => files[path] ?? '',
            write: (data: string) => {
                files[path] = data;
            },
            remove: () => {
                const existed = Object.hasOwn(files, path);
                delete files[path];
                return existed;
            },
            copy: (target: string) => {
                files[target] = files[path] ?? '';
                return true;
            },
        };
    }

    function makeFolder(path: string): HostFolder {
        return {
            name: path.replace(/^.*[\\/]/, ''),
            fsName: path,
            fullName: path,
            exists: true,
            create: () => true,
            getFiles: (mask?: string) => {
                const prefix = path.endsWith('/') ? path : path + '/';
                const out: any[] = [];
                const folderNames: string[] = [];
                for (const candidate of Object.keys(files)) {
                    if (!candidate.startsWith(prefix)) continue;
                    const rest = candidate.slice(prefix.length);
                    const slash = rest.indexOf('/');
                    if (slash === -1) {
                        if (!mask || candidate.endsWith(mask.replace('*', ''))) {
                            out.push(makeFile(candidate));
                        }
                    } else {
                        const name = rest.slice(0, slash);
                        if (folderNames.indexOf(name) === -1) folderNames.push(name);
                    }
                }
                for (const name of folderNames) out.push(makeFolder(prefix + name));
                return out as HostFile[];
            },
        };
    }

    const host: MockHost = {
        files,
        app: { project: { numItems: 0, item: () => null, selection: [] } } as any,
        os: 'Windows 10',
        userData: 'C:/Users/test/AppData/Roaming',
        myDocuments: 'C:/Users/test/Documents',
        temp: 'C:/Temp',
        file: makeFile,
        folder: makeFolder,
        readFile: (path: string) => (Object.hasOwn(files, path) ? files[path] : null),
        writeFile: (path: string, data: string) => {
            files[path] = data;
        },
        alert: () => {},
        callSystem: () => '',
        evalFile: () => {},
        now: () => new Date(2026, 0, 2, 3, 4, 5),
    };
    return host;
}

/** Install a mock host for the duration of a test. */
export function useMockHost(files: { [path: string]: string } = {}): MockHost {
    const host = createMockHost(files);
    setHost(host);
    return host;
}

const CONSTRUCTOR_NAMES = [
    'CompItem',
    'FolderItem',
    'ShapeLayer',
    'TextLayer',
    'CameraLayer',
    'LightLayer',
    'FootageItem',
    'SolidSource',
    'PlaceholderSource',
    'FileSource',
    'MarkerValue',
] as const;

/** Publish the mock AE constructors on the global scope (for `globalConstructors`). */
export function installMockConstructors(): void {
    const scope = globalThis as unknown as Record<string, unknown>;
    for (const name of CONSTRUCTOR_NAMES) {
        scope[name] = (mockConstructors as Record<string, unknown>)[name] ?? MarkerValue;
    }
}

/** Remove the mock AE constructors from the global scope. */
export function restoreConstructors(): void {
    const scope = globalThis as unknown as Record<string, unknown>;
    for (const name of CONSTRUCTOR_NAMES) {
        delete scope[name];
    }
}
