import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const frontend = 'src/typescript/frontend/';
const en = JSON.parse(read('src/locales/english.json'));
const ru = JSON.parse(read('src/locales/russian.json'));
const settings = read(frontend + 'settings/index.tsx');
const pages = read(frontend + 'settings/Astro.tsx');

test('RU and EN labels, placeholder counts and both menu entries', () => {
	assert.deepEqual(Object.keys(en).sort(), Object.keys(ru).sort());
	const tokens = s => (s.match(/\{\d+\}/g) || []).sort();
	for (const key of Object.keys(en)) assert.deepEqual(tokens(en[key]), tokens(ru[key]), key);
	for (const strings of [en, ru]) {
		assert.equal(strings.strMillennium, 'Astrolennium');
		assert.match(strings.strMillenniumLibraryManager, /Astrolennium/);
		for (const [, key] of (settings + pages).matchAll(/\blocale\.(\w+)/g)) assert.ok(strings[key]?.trim(), key);
	}
});

test('legacy routes and config remain available', () => {
	const routes = Array.from(settings.matchAll(/route: '\/millennium\/settings\/(\w+)'/g), m => m[1]);
	assert.deepEqual(routes.sort(), ['about', 'general', 'logs', 'performance', 'plugins', 'quickcss', 'themes', 'updates']);
	assert.match(pages, /draft\.general\.legacyMode = !enabled/);
	assert.match(pages, /!config\.general\.injectCSS/);
	assert.match(read('src/bindings/default_cfg.cc'), /"legacyMode", false/);
	assert.doesNotMatch(read(frontend + 'settings/astroStyles.ts'), /(?:animation|transition|backdrop-filter|box-shadow)\s*:/);
});

test('alpha display, updater feed, platform package and version agree', () => {
	const version = '0.1.0-alpha.1';
	assert.ok(pages.includes("ASTRO_VERSION = '" + version + "'"));
	assert.ok(read('src/include/millennium/astrolennium_version.h').includes('ASTROLENNIUM_VERSION "' + version + '"'));
	assert.ok(read('scripts/astro/package_alpha.py').includes("VERSION = '" + version + "'"));
	assert.ok(read('src/include/millennium/millennium_updater.h').includes('repos/astroproject-open/Astrolennium/releases'));
	const resource = read('scripts/version.rc.in');
	assert.equal(resource.split(version).length - 1, 2);
	assert.match(resource, /#define VER_FILEVERSION\s+0,1,0,1/);
	const updater = read('src/engine/millennium_updater.cc');
	assert.match(updater, /parse_version\(ASTROLENNIUM_VERSION\)/);
	assert.match(updater, /target_name = "astrolennium-"/);
	assert.match(updater, /release.value\("draft", false\)/);
});
