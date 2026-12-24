/**
 * Generates src/data/inline-sprite.ts from the built public/sprite.svg.
 *
 * A few icons use internal `url(#...)` references (gradients, masks, clip paths). Some
 * browsers do NOT resolve those references when the symbol is pulled from an EXTERNAL sprite
 * via <use href="/sprite.svg#id"> — external <use> works for simple symbols, but internal
 * url() references inside externally-referenced content are not resolved. The fix is to inline
 * these specific symbols into the page and reference them same-document (<use href="#id">).
 * This script carves them out of the full sprite so the inline copy can never drift from the
 * source.
 *
 * Keep this list in sync with INLINE_SPRITE_ICONS in src/scripts/shared.ts.
 * Only icons that are actually rendered need to be here; the full set of icons with internal
 * references is: kinetik, parcel, webcomponents, eon-home, pph, vuepress, posthtml.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const INLINE_SPRITE_ICONS = ['svg-parcel', 'svg-posthtml', 'svg-vuepress'];

const sprite = readFileSync('public/sprite.svg', 'utf8');

const symbols = INLINE_SPRITE_ICONS.map(id => {
	const match = sprite.match(new RegExp(String.raw`<symbol\b[^>]*\bid="${id}"[^>]*>[\s\S]*?</symbol>`));

	if (!match) {
		throw new Error(`inline-sprite: symbol "${id}" not found in public/sprite.svg (run "yarn svg" first)`);
	}

	return match[0];
}).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>`;

const output = `export const inlineSprite = ${JSON.stringify(svg)};`;

writeFileSync('src/data/inline-sprite.ts', output);

console.log(`inline-sprite: wrote src/data/inline-sprite.ts (${INLINE_SPRITE_ICONS.join(', ')})`);
