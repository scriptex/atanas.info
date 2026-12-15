#!/usr/bin/env ts-node-script

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { v2 as cloudinary } from 'cloudinary';
import { config as dotenvConfig } from 'dotenv';

import { CLOUDINARY_FOLDER, CLOUDINARY_FOLDERS, log } from '@scripts/shared';

dotenvConfig({
	path: '.env.local'
});

cloudinary.config({
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME
});

const IMAGES_ROOT = join(process.cwd(), 'public', 'images');

// Records the md5 of every image already uploaded, keyed by Cloudinary public_id, so each
// run only uploads files that are new or whose contents changed. Committed to the repo so
// the state is shared across machines and CI. Pass --force to re-upload everything (e.g.
// after assets were deleted from Cloudinary).
const MANIFEST_PATH = join(process.cwd(), 'bin', 'cloudinary-manifest.json');
const force = process.argv.includes('--force');

type Manifest = Record<string, string>;

const IMAGE_EXTENSIONS = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);

const walk = (dir: string): string[] =>
	readdirSync(dir).flatMap(entry => {
		const full = join(dir, entry);

		if (statSync(full).isDirectory()) {
			return walk(full);
		}

		return IMAGE_EXTENSIONS.has(extname(full).toLowerCase()) ? [full] : [];
	});

const errorMessage = (error: unknown): string => {
	if (error instanceof Error) {
		return error.message;
	}

	if (error && typeof error === 'object') {
		const candidate = error as { error?: { message?: unknown }; message?: unknown };

		if (typeof candidate.message === 'string') {
			return candidate.message;
		}

		if (typeof candidate.error?.message === 'string') {
			return candidate.error.message;
		}

		try {
			return JSON.stringify(error);
		} catch {
			return String(error);
		}
	}

	return String(error);
};

const toPublicId = (file: string): string => {
	const rel = relative(IMAGES_ROOT, file).replace(/\\/g, '/');

	return `${CLOUDINARY_FOLDER}/${rel.replace(/\.[^.]+$/, '')}`;
};

const md5 = (file: string): string => createHash('md5').update(readFileSync(file)).digest('hex');

const loadManifest = (): Manifest => {
	if (!existsSync(MANIFEST_PATH)) {
		return {};
	}

	try {
		return JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
	} catch {
		log('atanas.info: Could not parse cloudinary-manifest.json, treating all images as new.');

		return {};
	}
};

(async () => {
	const manifest = loadManifest();
	const files = CLOUDINARY_FOLDERS.flatMap(folder => walk(join(IMAGES_ROOT, folder)));

	let uploaded = 0;
	let skipped = 0;

	for (const file of files) {
		const publicId = toPublicId(file);
		const hash = md5(file);

		if (!force && manifest[publicId] === hash) {
			skipped += 1;
			continue;
		}

		try {
			await cloudinary.uploader.upload(file, {
				invalidate: true,
				overwrite: true,
				public_id: publicId,
				resource_type: 'image'
			});

			manifest[publicId] = hash;

			uploaded += 1;

			log(`atanas.info: Uploaded ${publicId}`);
		} catch (error) {
			log(`atanas.info: Failed to upload ${publicId}: ${errorMessage(error)}`);
		}
	}

	writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, Object.keys(manifest).sort(), '\t')}\n`);

	log(`atanas.info: Done. ${uploaded} uploaded, ${skipped} unchanged (of ${files.length}).`);
})();
