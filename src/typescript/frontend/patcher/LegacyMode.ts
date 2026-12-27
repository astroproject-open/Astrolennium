// Keep the overrides in a separate layer. Important declarations in a layer take
// precedence over the unlayered !important rules used by many desktop themes.
export const legacyCss = `
@layer astrolennium-legacy {
	*, *::before, *::after {
		backdrop-filter: none !important;
	}
	:where(*:not(:focus-within, :active, input, select, textarea, button, [role="button"], [aria-selected="true"], [aria-checked="true"])) {
		box-shadow: none !important;
	}
	:where(*:not(progress, [role="progressbar"], [role="progressbar"] *, [role="status"], [role="status"] *, [aria-busy="true"], [aria-busy="true"] *)) {
		animation-duration: 1ms !important;
		animation-delay: 0s !important;
		animation-iteration-count: 1 !important;
	}
}`;

const styles = new WeakMap<Document, HTMLStyleElement>();

// A blanket non-zero transition-duration would enable transitions on elements
// with the default transition-property: all. Accelerate only real transitions
// and let the browser dispatch transitionend for menus and dialogs.
function shortenTransition(event: TransitionEvent) {
	const target = event.target as Element | null;
	if (!target?.getAnimations) return;
	for (const animation of target.getAnimations()) {
		if (!('transitionProperty' in animation) || animation.transitionProperty !== event.propertyName) continue;
		const duration = animation.effect?.getComputedTiming().activeDuration;
		if (typeof duration === 'number' && duration > 50 && animation.playbackRate === 1) {
			animation.updatePlaybackRate(duration / 50);
		}
	}
}

// Called only for documents with a theme stylesheet. Keep no strong references
// to popup documents, and remove only the node we own when the user opts out.
export function setLegacyMode(document: Document, enabled: boolean) {
	const previous = styles.get(document);
	if (!enabled) {
		if (previous) {
			document.removeEventListener('transitionrun', shortenTransition, true);
			previous.remove();
			styles.delete(document);
		}
		return;
	}
	if (previous?.isConnected || !document.head) return;
	const style = document.createElement('style');
	style.id = 'AstrolenniumLegacyMode';
	style.textContent = legacyCss;
	document.head.appendChild(style);
	document.addEventListener('transitionrun', shortenTransition, true);
	styles.set(document, style);
}
