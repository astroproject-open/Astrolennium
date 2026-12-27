import test from 'node:test';
import assert from 'node:assert/strict';
import { setLegacyMode } from '../../src/typescript/frontend/patcher/LegacyMode.ts';

function mockDocument() {
	const nodes = new Set();
	const listeners = new Set();
	return {
		nodes, listeners,
		head: { appendChild(node) { nodes.add(node); } },
		createElement(tag) {
			assert.equal(tag, 'style');
			return {
				get isConnected() { return nodes.has(this); },
				remove() { nodes.delete(this); },
			};
		},
		addEventListener(type, cb, capture) {
			assert.equal(type, 'transitionrun');
			assert.equal(capture, true);
			listeners.add(cb);
		},
		removeEventListener(type, cb, capture) {
			assert.equal(type, 'transitionrun');
			assert.equal(capture, true);
			listeners.delete(cb);
		},
	};
}

test('disabled by default, idempotent and reversible without editing theme nodes', () => {
	const doc = mockDocument();
	const theme = Object.freeze({ href: 'theme.css' });
	doc.nodes.add(theme);
	setLegacyMode(doc, false);
	assert.deepEqual([...doc.nodes], [theme]);
	assert.equal(doc.listeners.size, 0);
	setLegacyMode(doc, true);
	setLegacyMode(doc, true);
	assert.equal(doc.nodes.size, 2);
	assert.equal(doc.listeners.size, 1);
	const [, style] = doc.nodes;
	assert.match(style.textContent, /backdrop-filter: none/);
	assert.match(style.textContent, /box-shadow: none/);
	assert.match(style.textContent, /animation-iteration-count: 1/);
	assert.doesNotMatch(style.textContent, /(?:^|\s)filter:|transition-property:|pointer-events:/);
	setLegacyMode(doc, false);
	setLegacyMode(doc, false);
	assert.deepEqual([...doc.nodes], [theme]);
	assert.equal(doc.listeners.size, 0);
});

test('each document owns its style and a missing style can be recreated', () => {
	const a = mockDocument(), b = mockDocument();
	setLegacyMode(a, true);
	setLegacyMode(b, true);
	a.nodes.clear();
	setLegacyMode(a, true);
	assert.equal(a.nodes.size, 1);
	assert.equal(a.listeners.size, 1);
	setLegacyMode(a, false);
	assert.equal(b.nodes.size, 1);
	assert.equal(b.listeners.size, 1);
});

test('only long CSS transitions for the triggering property are accelerated', () => {
	const doc = mockDocument();
	setLegacyMode(doc, true);
	const [listener] = doc.listeners;
	const changes = [];
	const transition = (prop, ms, playbackRate = 1) => ({
		transitionProperty: prop, playbackRate,
		effect: { getComputedTiming: () => ({ activeDuration: ms }) },
		updatePlaybackRate(rate) { changes.push(rate); },
	});
	const target = { getAnimations: () => [
		{}, transition('opacity', 250), transition('opacity', 40),
		transition('color', 500), transition('opacity', 100, 2),
	] };
	listener({ target, propertyName: 'opacity' });
	assert.deepEqual(changes, [5]);
});
