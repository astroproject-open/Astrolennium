import { pluginSelf } from '@steambrew/sdk';
import { ConditionalControlFlowType as ModuleType, Patch, ThemeItem } from '../types';
import { DOMModifier, classListMatch, constructThemePath } from './Dispatch';
import { EvaluateConditions } from './v2/Conditions';
import { PatchV1, EvaluateStatements } from './v1/Conditions';
import { PatchRootMenu } from '../utils/root-menu';
import { SteamLocale } from '../utils/localization-manager';

const EvaluateModule = (module: string, type: ModuleType, document: Document) => {
	const activeTheme: ThemeItem = pluginSelf.activeTheme;
	switch (type) {
		case ModuleType.TargetCss:
			DOMModifier.AddStyleSheet(document, constructThemePath(activeTheme.native, module));
			break;
		case ModuleType.TargetJs:
			DOMModifier.AddJavaScript(document, constructThemePath(activeTheme.native, module));
			break;
	}
};

/**
 * @brief evaluates list of; or single module
 *
 * @param module module(s) to be injected into the frame
 * @param type the type of the module
 * @returns null
 */
const SanitizeTargetModule = (module: string | Array<string> | undefined, type: ModuleType, document: Document) => {
	if (module === undefined) {
		return;
	} else if (typeof module === 'string') {
		EvaluateModule(module, type, document);
	} else if (Array.isArray(module)) {
		module.forEach((node) => EvaluateModule(node, type, document));
	}
};

const EvaluatePatches = (activeTheme: ThemeItem, documentTitle: string, classList: string[], document: Document) => {
	(activeTheme.data.Patches ?? []).forEach((patch: Patch) => {
		const match = patch.MatchRegexString;

		const alternateMatch = match === '^Steam$' ? '^Steam Games List$' : undefined;

		const isMatch =
			(documentTitle.match(match) || classListMatch(classList, match)) ||
			(alternateMatch !== undefined && (documentTitle.match(alternateMatch) || classListMatch(classList, alternateMatch)));

		if (!isMatch) {
			return;
		}

		SanitizeTargetModule(patch?.TargetCss, ModuleType.TargetCss, document);
		SanitizeTargetModule(patch?.TargetJs, ModuleType.TargetJs, document);

		// backwards compatibility with old millennium versions.
		const PatchV1 = patch as PatchV1;

		if (pluginSelf.conditionVersion == 1 && PatchV1?.Statement !== undefined) {
			EvaluateStatements(PatchV1, document);
		}
	});
};

/**
 * parses all classnames from a window and concatenates into one list
 * @param context window context from g_popupManager
 * @returns
 */
const getDocumentClassList = (context: any): string[] => {
	const bodyClass: string = context?.params?.body_class ?? String();
	const htmlClass: string = context?.params?.html_class ?? String();

	return `${bodyClass} ${htmlClass}`.split(' ').map((className: string) => '.' + className);
};

/**
 * This function adds helpful classes to the documentElement to help with CSS targeting.
 */
export function addWindowBreadcrumbs(windowContext: any) {
	function addBreadCrumb(breadcrumb: string) {
		windowContext.window.document.documentElement.classList.add(breadcrumb);
	}

	if (windowContext?.m_strName === 'SP Desktop_uid0') {
		addBreadCrumb('MillenniumWindow_MainSteamWindow');
		return;
	}

	if (windowContext?.m_strName === 'friendslist_uid0') {
		addBreadCrumb('MillenniumWindow_FriendsList');
		return;
	}

	if (windowContext?.m_strName?.includes('chat_ChatWindow_')) {
		addBreadCrumb('MillenniumWindow_FriendChatWindow');
		return;
	}

	if (windowContext?.m_strName?.includes('contextmenu')) {
		addBreadCrumb('MillenniumWindow_ContextMenu');
		addBreadCrumb((windowContext?.m_strTitle ?? '').replace(/[^a-zA-Z0-9]/g, '_'));
	}

	if (windowContext?.m_strTitle === SteamLocale('#Settings_Title')) {
		addBreadCrumb('MillenniumWindow_Settings');
		return;
	}

	/** likely the properties window of an app/game */
	if (windowContext?.m_rgParams?.minHeight === 601 && windowContext?.m_rgParams?.minWidth === 842) {
		addBreadCrumb('MillenniumWindow_GameProperties');
	}
}

// The SDK replays existing popups on registration. The startup scan and the
// creation callback can therefore see the same Document in either order.
// Window objects can survive navigation; never use them as a document cache.
const patched = new WeakMap<Document, {
	head: HTMLHeadElement;
	title: string;
	bodyClass: string;
	htmlClass: string;
	name: string;
	windowTitle: string;
	theme: ThemeItem;
}>();

export function patchDocumentContext(windowContext: any) {
	const document: Document | undefined = windowContext?.window?.document;
	if (!document?.head) return;
	const { title, m_strName: name, m_strTitle: windowTitle, params } = windowContext;
	const bodyClass = params?.body_class;
	const htmlClass = params?.html_class;
	const prev = patched.get(document);
	if (prev && prev.head === document.head && prev.title === title && prev.bodyClass === bodyClass &&
		prev.htmlClass === htmlClass && prev.name === name && prev.windowTitle === windowTitle && prev.theme === pluginSelf.activeTheme) return;

	const stamp = { head: document.head, title, bodyClass, htmlClass, name, windowTitle, theme: pluginSelf.activeTheme };
	addWindowBreadcrumbs(windowContext);

	// Append Quick CSS to global document (publicly shared)
	DOMModifier.AddStyleSheetFromText(document, pluginSelf.quickCss, 'MillenniumQuickCss');

	for (const plugin of pluginSelf.enabledPlugins) {
		document.documentElement.classList.add(plugin);
	}

	document.documentElement.setAttribute('data-millennium-plugin', pluginSelf?.enabledPlugins?.join(' '));

	if (pluginSelf.isDefaultTheme) {
		patched.set(document, stamp);
		return;
	}

	const activeTheme: ThemeItem = pluginSelf.activeTheme;
	const classList: string[] = getDocumentClassList(windowContext);
	const documentTitle: string = windowContext.title;

	// Append System Accent Colors to global document (publicly shared)
	DOMModifier.AddStyleSheetFromText(document, pluginSelf.systemColor, 'SystemAccentColorInject');
	// Append old global colors struct to DOM
	pluginSelf?.GlobalsColors && DOMModifier.AddStyleSheetFromText(document, pluginSelf.GlobalsColors, 'GlobalColors');

	if (activeTheme?.data?.Conditions) {
		pluginSelf.conditionVersion = 2;
		EvaluateConditions(activeTheme, documentTitle, classList, document);
	} else {
		pluginSelf.conditionVersion = 1;
	}
	if (activeTheme?.data?.Patches?.length) {
		EvaluatePatches(activeTheme, documentTitle, classList, document);
		windowContext.window.HAS_INJECTED_THEME = true;
	}

	/** Inject root colors */
	pluginSelf?.RootColors && DOMModifier.AddStyleSheetFromText(document, pluginSelf.RootColors, 'RootColors');
	patched.set(document, stamp);
}

export function patchMissedDocuments() {
	for (const popup of g_PopupManager?.GetPopups() ?? []) patchDocumentContext(popup);
}

let resolveConfigReady: () => void;
export const configReady: Promise<void> = new Promise(res => { resolveConfigReady = res; });

export function signalConfigReady() { resolveConfigReady(); }

export async function onWindowCreatedCallback(windowContext: any): Promise<void> {
	await configReady;

	const windowTitle = windowContext.m_strTitle;

	/** Patch the steam root menu to add the Millennium root menu */
	if (windowTitle === 'Steam Root Menu') {
		PatchRootMenu();
	}

	const prevMainWindow = pluginSelf.mainWindow;
	pluginSelf.mainWindow = g_PopupManager?.GetExistingPopup?.('SP Desktop_uid0')?.m_popup?.window;

	if (!prevMainWindow && pluginSelf.mainWindow) {
		window.dispatchEvent(new CustomEvent('millennium-main-window-ready'));
	}

	patchDocumentContext(windowContext);
	schedulePopupScan();
}

// Keep recovery for popups without a creation notification, but scan only
// once per burst of callbacks (in particular during startup).
let scanPending = false;
function schedulePopupScan() {
	if (scanPending) return;
	scanPending = true;
	queueMicrotask(() => {
		scanPending = false;
		patchMissedDocuments();
	});
}
