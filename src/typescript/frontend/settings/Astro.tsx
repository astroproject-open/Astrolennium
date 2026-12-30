import { pluginSelf } from '@steambrew/sdk';
import { locale } from '../utils/localization-manager';
import { useMillenniumState, useUpdateConfig } from '../utils/config-provider';
import { AstroMark } from '../components/AstroMark';

export const ASTRO_VERSION = '0.1.0-alpha.1';

const paths = {
	general: 'M3 7h3m4 0h11M3 17h11m4 0h3M6 4v6h4V4zM14 14v6h4v-6z',
	themes: 'M12 3a9 9 0 1 0 0 18c5 0-1-6 4-6h2c5 0 4-12-6-12ZM7 11h.2M10 7.5h.2M14 7.5h.2M17 11h.2',
	plugins: 'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0ZM12 18v4',
	performance: 'M3.8 18a9 9 0 1 1 16.4 0M12 14l5-6M5 13h1m1-5 .7.7M12 6v1m6 6h1M11 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
	css: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
	updates: 'M20 5v6h-6m6 0a8 8 0 0 0-15-3M4 19v-6h6m-6 0a8 8 0 0 0 15 3',
	logs: 'M4 3h12l4 4v14H4ZM8 9h4m-4 4h8m-8 4h8',
	about: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M11 11h1v5m-1 0h2m-1-9v.4',
	blur: 'M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM9 14a3 3 0 0 0 3 3',
	shadows: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
	motion: 'm5 6 6 6-6 6m8-12 6 6-6 6',
};

export function AstroIcon({ name }: { name: keyof typeof paths }) {
	return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function AstroHeader() {
	return (
		<div className="AstroHeader">
			<AstroMark size={39} />
			<div><strong>Astrolennium</strong><small>Astro Project</small></div>
			<span>{ASTRO_VERSION}</span>
		</div>
	);
}

export function PerformanceView() {
	const config = useMillenniumState();
	const updateConfig = useUpdateConfig();
	if (!config) return null;
	const enabled = config.general.legacyMode === true;
	const blocked = !config.general.injectCSS;
	return (
		<div className="AstroPanel">
			<div className="AstroHero" data-on={enabled && !blocked}>
				<div>
					<h2 id="astro-legacy">{locale.themeLegacyMode}</h2>
					<p id="astro-description">{blocked ? locale.astroEnableCSS : locale.themeLegacyModeDescription}</p>
				</div>
				<button type="button" className="AstroSwitch" role="switch" aria-checked={enabled}
					aria-labelledby="astro-legacy" aria-describedby="astro-description" disabled={blocked}
					onClick={() => updateConfig((draft) => { draft.general.legacyMode = !enabled; })} />
			</div>
			<h3>{locale.astroEffects}</h3>
			<div className="AstroRows">
				<div><AstroIcon name="blur" /><span>{locale.astroBlur}</span><b>{locale.astroNoBlur}</b></div>
				<div><AstroIcon name="shadows" /><span>{locale.astroShadows}</span><b>{locale.astroFewerShadows}</b></div>
				<div><AstroIcon name="motion" /><span>{locale.astroMotion}</span><b>{locale.astroShortMotion}</b></div>
			</div>
			<p className="AstroNote"><AstroIcon name="about" />{locale.astroThemeNote}</p>
		</div>
	);
}

function localDate(value?: string | number) {
	const date = new Date(value ?? '');
	return isNaN(date.getTime()) ? '—' : date.toLocaleString(navigator.language);
}

export function AboutView() {
	return (
		<div className="AstroPanel">
			<div className="AstroHero AstroIdentity">
				<AstroMark size={74} />
				<div><h2>Astrolennium</h2><p>{locale.astroByline}</p></div>
			</div>
			<h3>{locale.astroBuild}</h3>
			<div className="AstroRows">
				<div><span>{locale.strAboutVersion}</span><b>{ASTRO_VERSION}</b></div>
				<div><span>{locale.astroRuntime}</span><b>Millennium {pluginSelf.version}</b></div>
				<div><span>{locale.strClientApiVersion}</span><b>{window.MILLENNIUM_FRONTEND_LIB_VERSION ?? '—'}</b></div>
				<div><span>{locale.strBrowserApiVersion}</span><b>{window.MILLENNIUM_BROWSER_LIB_VERSION ?? '—'}</b></div>
				<div><span>{locale.strAboutBuildDate}</span><b>{localDate(pluginSelf.buildDate)}</b></div>
				<div><span>{locale.strLoaderBuildDate}</span><b>{localDate(window.MILLENNIUM_LOADER_BUILD_DATE)}</b></div>
			</div>
			<p className="AstroNote">{locale.astroCredits}</p>
		</div>
	);
}
