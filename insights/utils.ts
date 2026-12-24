import * as cheerio from 'cheerio';
import type { LastFMImage, LastFMUserResponse } from 'lastfm-node-client';

import type { Query } from '@lib/mongodb';
import clientPromise, { queryGithub, queryGitlab, queryLastFM, queryListenBrainz, queryNPM } from '@lib/mongodb';

import { log } from '@scripts/shared';

export type Project = Readonly<{
	name: string;
	url: string;
}>;

export type Contribution = {
	color: string;
	count: null | number;
};

export type LastFMAlbum = {
	artist: string;
	images: LastFMImage[];
	name: string;
};

export type LastFMInsights = {
	error: boolean;
	info: LastFMUserResponse | null;
	topAlbums: LastFMAlbum[];
	updated: number;
	weeklyAlbumChart: LastFMAlbum[];
};

export type InsightsType = 'Github' | 'Gitlab' | 'LastFM' | 'ListenBrainz' | 'NPM';

export const asyncForEach = async <T, R>(
	array: T[],
	callback: (item: T, index: number, arr: T[]) => R
): Promise<void> => {
	for (let index = 0; index < array.length; index++) {
		await callback(array[index], index, array);
	}
};

export const sortProjects = (projects: Project[]): Project[] => {
	return projects.sort((a: Project, b: Project) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
};

export const getContributions = async (url = 'https://github.com/scriptex'): Promise<Record<string, Contribution>> =>
	await fetch(url)
		.then(res => res.text())
		.then((markup: string) => {
			const $ = cheerio.load(markup);

			return $('.ContributionCalendar-day')
				.get()
				.reduce((data, rect) => {
					const date = $(rect).data('date') as string | void;

					if (!date) {
						return data;
					}

					return {
						...data,
						[date]: {
							color: $(rect).attr('fill'),
							count: Number.parseInt($(rect).text()[0], 10)
						}
					};
				}, {});
		});

export const getQuery = (type: InsightsType): Query => {
	switch (type) {
		case 'Github':
			return queryGithub;
		case 'Gitlab':
			return queryGitlab;
		case 'NPM':
			return queryNPM;
		case 'LastFM':
			return queryLastFM;
		case 'ListenBrainz':
			return queryListenBrainz;
		default:
			return {};
	}
};

export const saveInsights = async <T>(data: T, type: InsightsType): Promise<void> => {
	const client = await clientPromise;
	const db = client.db('All');
	const query = getQuery(type);
	const options = { upsert: true };
	const collection = db.collection('Insights');

	await collection.updateOne(query, { $set: { ...query, data } }, options);

	log(`atanas.info: Successfully saved insights data from ${type}.`);
};
