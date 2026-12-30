// Scoped to the settings surface. Steam supplies its own CSS module suffixes.
export const astroStyles = `
.AstroShell {
	--astro-accent: #65e1d3;
	--astro-muted: #a9b8c5;
	display: flex;
	flex-direction: column;
	height: 100%;
	min-height: 0;
	width: 100%;
	color: #edf3fa;
	background: #171d25;
	font-family: "Motiva Sans", "Segoe UI", sans-serif;
}
.AstroHeader {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 14px 26px;
	background: #121820;
	border-bottom: 1px solid #303944;
	flex: none;
}
.AstroHeader strong { display: block; font-size: 20px; letter-spacing: -.5px; line-height: 24px; font-weight: 600; }
.AstroHeader small { font-size: 10px; text-transform: uppercase; letter-spacing: 2px; color: var(--astro-accent); font-weight: 600; }
.AstroHeader span { margin-left: auto; font-size: 13px; font-variant-numeric: tabular-nums; color: var(--astro-accent); background: #193237; padding: 5px 11px; border: 1px solid #275054; border-radius: 5px; }
.AstroSurface { flex: 1; min-height: 0; position: relative; }
.AstroSurface .MillenniumSettings { height: 100%; background: #1b212a; border-top: 0; }
.AstroShell :is(.PageListColumn, [class*="PagedSettingsDialog_PageList"]) { background: #151b23; border-right: 1px solid #303944; }
.AstroShell .PageListColumn { min-width: 232px; overflow-y: auto; }
.AstroShell :is(.PageListItem, [class*="PageListItem_"]):has(svg) { color: #b6c4d2; }
.AstroShell :is(.PageListItem, [class*="PageListItem_"]):has(svg):hover { background-color: #232e39; color: #fff; }
.AstroShell :is(.PageListItem, [class*="PageListItem_"]):is(.Active, [class*="Active_"], [class*="Selected_"], [aria-selected="true"]) {
	background: #1c3b40;
	color: var(--astro-accent);
	border-inline-start: 3px solid var(--astro-accent);
}
.AstroShell .MillenniumSettings :is(.DialogControlsSectionHeader, [class*="SettingsDialogSubHeader"]) { color: var(--astro-accent); }
.AstroShell .MillenniumSettings [class*="PagedSettingsDialog_PageContent"] { background: #1b212a; }
.AstroPanel { color: #edf3fa; width: 100%; max-width: 860px; padding: 4px 0 24px; }
.AstroPanel h2, .AstroPanel h3, .AstroPanel p { margin: 0; font-family: inherit; }
.AstroPanel h2 { font-size: 23px; line-height: 1.25; font-weight: 600; letter-spacing: -.45px; }
.AstroPanel h3 { margin: 28px 0 12px; color: var(--astro-muted); font-size: 12px; line-height: 1.4; font-weight: 600; letter-spacing: 1.3px; text-transform: uppercase; }
.AstroPanel p { font-size: 14px; line-height: 1.55; color: #bcc9d5; }
.AstroPanel svg { flex: none; }
.AstroHero, .AstroRows { background: #232c37; border: 1px solid #34404e; border-radius: 8px; }
.AstroHero { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 24px; }
.AstroHero p { margin-top: 8px; max-width: 55ch; }
.AstroHero[data-on="true"], .AstroIdentity { background: #1b3338; border-color: #33565a; }
.AstroIdentity { justify-content: flex-start; }
.AstroIdentity h2 { font-size: 28px; }
.AstroSwitch { flex: none; padding: 3px; width: 48px; height: 26px; border: 0; border-radius: 18px; background: #607080; cursor: pointer; }
.AstroSwitch::before { content: ''; display: block; width: 20px; height: 20px; background: white; border-radius: 50%; }
.AstroSwitch[aria-checked="true"] { background: var(--astro-accent); }
.AstroSwitch[aria-checked="true"]::before { margin-left: auto; background: #102127; }
.AstroSwitch:focus-visible { outline: 2px solid white; outline-offset: 4px; }
.AstroSwitch:disabled { opacity: .46; cursor: default; }
.AstroRows > div { display: flex; align-items: center; padding: 14px 19px; gap: 13px; font-size: 15px; line-height: 1.4; }
.AstroRows > div + div { border-top: 1px solid #35404b; }
.AstroRows svg, .AstroNote svg { color: var(--astro-accent); }
.AstroRows b { margin-left: auto; font-weight: 500; text-align: right; color: #c4d5e0; font-variant-numeric: tabular-nums; }
.AstroPanel .AstroNote { display: flex; gap: 10px; color: var(--astro-muted); margin: 18px 2px; }
@media (max-width: 850px) {
	.AstroHero, .AstroRows > div { padding: 12px; gap: 10px; }
	.AstroRows > div { font-size: 14px; flex-wrap: wrap; }
	.AstroHeader { padding: 8px 16px; }
}
`;
