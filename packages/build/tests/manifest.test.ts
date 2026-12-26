import { describe, expect, it } from 'vitest';

import { buildManifest, defaultExtensions, headlessExtension } from '../src/manifest/manifest.js';

describe('buildManifest', () => {
    const xml = buildManifest();

    it('targets the CEP 5.0 / AEFT 12.0 floor', () => {
        expect(xml).toContain('Version="5.0"');
        expect(xml).toContain('<Host Name="AEFT" Version="12.0" />');
        expect(xml).toContain('<RequiredRuntime Name="CSXS" Version="5.0" />');
    });

    it('declares the launcher + main panel extensions', () => {
        expect(xml).toContain('<Extension Id="com.example.cep.launcher" Version="1.0" />');
        expect(xml).toContain('<Extension Id="com.example.cep.panel" Version="1.0" />');
        expect(xml).toContain('<MainPath>./launcher.html</MainPath>');
        expect(xml).toContain('<MainPath>./index.html</MainPath>');
        expect(xml).toContain('<ScriptPath>./bin/index.jsx</ScriptPath>');
    });

    it('enables node + mixed context', () => {
        expect(xml).toContain('<Parameter>--enable-nodejs</Parameter>');
        expect(xml).toContain('<Parameter>--mixed-context</Parameter>');
    });

    it('produces a well-formed envelope', () => {
        expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
        expect(xml.trimEnd().endsWith('</ExtensionManifest>')).toBe(true);
        expect(xml).toContain('<DispatchInfoList>');
    });

    it('honours overrides', () => {
        const custom = buildManifest({
            bundleName: 'CepExtension',
            hostVersion: '13.0',
            extensions: defaultExtensions(),
        });
        expect(custom).toContain('ExtensionBundleName="CepExtension"');
        expect(custom).toContain('<Host Name="AEFT" Version="13.0" />');
    });
});

describe('headless host extension', () => {
    const xml = buildManifest();
    const hostBlock =
        /<Extension Id="com\.example\.cep\.host">([\s\S]*?)<\/Extension>/.exec(xml)?.[1] ?? '';

    it('is declared as a Custom extension', () => {
        expect(xml).toContain('<Extension Id="com.example.cep.host" Version="1.0" />');
        expect(hostBlock).toContain('<Type>Custom</Type>');
        expect(hostBlock).toContain('<MainPath>./host.html</MainPath>');
        expect(hostBlock).toContain('<ScriptPath>./bin/headless.jsx</ScriptPath>');
    });

    it('starts on host events and is not auto-visible', () => {
        expect(hostBlock).toContain('<StartOn>');
        expect(hostBlock).toContain('<Event>com.adobe.csxs.events.ApplicationInitialized</Event>');
        expect(hostBlock).toContain('<Event>com.adobe.csxs.events.ApplicationActivate</Event>');
        expect(hostBlock).toContain('<Event>applicationActivate</Event>');
        expect(hostBlock).toContain('<Event>com.adobe.csxs.events.DocumentAfterActivate</Event>');
        expect(hostBlock).toContain('<Event>documentAfterActivate</Event>');
        expect(hostBlock).toContain('<AutoVisible>false</AutoVisible>');
    });

    it('has no menu label and includes valid hidden geometry', () => {
        expect(hostBlock).not.toContain('<Menu>');
        expect(hostBlock).toContain('<Geometry>');
        expect(hostBlock).toContain('<Width>640</Width>');
        expect(hostBlock).toContain('<Height>320</Height>');
    });

    it('builds the extension descriptor', () => {
        const extension = headlessExtension('com.example.ext');
        expect(extension.id).toBe('com.example.ext.host');
        expect(extension.type).toBe('Custom');
        expect(extension.lifecycle?.autoVisible).toBe(false);
        expect(extension.lifecycle?.startOn).toContain('applicationActivate');
        expect(extension.size).toEqual({ width: 640, height: 320 });
    });

    it('keeps the visible panels auto-visible', () => {
        expect(xml).toContain('<AutoVisible>true</AutoVisible>');
    });
});
