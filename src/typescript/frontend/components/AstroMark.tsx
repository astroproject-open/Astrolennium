// Astro Project mark. Inline paths keep the logo available offline in Steam.
export function AstroMark({ size = 28 }: { size?: number }) {
	return (
		<svg width={size} height={size} viewBox="72 68 305 305" aria-hidden="true">
			<path fill="#eff5ff" d="M144 251 230 94 258 147 219 222Q179 232 144 251ZM235 218 265 159 291 208Z M98 336 186 281 158 336ZM253 249 303 230 359 336 298 336Z" />
			<path fill="#53daca" d="M80 301Q186 215 350 210Q237 239 100 328ZM343 124 349 144 369 150 349 156 343 176 337 156 316 150 337 144Z" />
		</svg>
	);
}
