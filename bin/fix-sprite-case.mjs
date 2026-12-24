/**
 * Restores camelCase SVG element names in public/sprite.svg.
 *
 * svg-symbol-sprite (and html-minifier) parse the SVG as HTML, which lowercases camelCase
 * element names such as <linearGradient> -> <lineargradient>. That is harmless for INLINE SVG
 * (the browser's HTML parser re-adjusts the case), but the sprite is served as a standalone
 * .svg and parsed as case-sensitive XML, where <lineargradient> is an unknown element. Any
 * fill="url(#id)" pointing at it then resolves to nothing, so the shape renders unpainted.
 *
 * This step runs last in bin/svg.sh and rewrites the lowercased tags back to their correct form.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const CAMEL_CASE_ELEMENTS = [
	'linearGradient',
	'radialGradient',
	'clipPath',
	'textPath',
	'foreignObject',
	'feBlend',
	'feColorMatrix',
	'feComponentTransfer',
	'feComposite',
	'feConvolveMatrix',
	'feDiffuseLighting',
	'feDisplacementMap',
	'feDistantLight',
	'feDropShadow',
	'feFlood',
	'feFuncA',
	'feFuncB',
	'feFuncG',
	'feFuncR',
	'feGaussianBlur',
	'feImage',
	'feMerge',
	'feMergeNode',
	'feMorphology',
	'feOffset',
	'fePointLight',
	'feSpecularLighting',
	'feSpotLight',
	'feTile',
	'feTurbulence'
];

const SPRITE_PATH = 'public/sprite.svg';

let sprite = readFileSync(SPRITE_PATH, 'utf8');
let fixed = 0;

for (const name of CAMEL_CASE_ELEMENTS) {
	const lower = name.toLowerCase();

	if (lower === name) {
		continue;
	}

	// Opening tag <lineargradient ...> and closing tag </lineargradient>.
	const open = new RegExp(String.raw`<${lower}(?=[\s/>])`, 'g');
	const close = new RegExp(`</${lower}>`, 'g');

	sprite = sprite.replace(open, match => {
		fixed += 1;
		return `<${name}`;
	});
	sprite = sprite.replace(close, `</${name}>`);
}

writeFileSync(SPRITE_PATH, sprite);

console.log(`fix-sprite-case: restored ${fixed} camelCase element tag(s) in ${SPRITE_PATH}`);
