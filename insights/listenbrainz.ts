import { log } from '@scripts/shared';

import type { InsightsType } from './utils';
import { saveInsights } from './utils';

const USER = 'scriptex';
const API = 'https://api.listenbrainz.org/1';
const USER_AGENT = 'atanas.info ( https://atanas.info )';
const ITEMS_LIMIT = 20;
const INSIGHTS_TYPE: InsightsType = 'ListenBrainz';

export type ListenBrainzAlbum = Readonly<{
	artist: string;
	image: string;
	name: string;
}>;

export type ListenBrainzInsights = Readonly<{
	error: boolean;
	listenCount: null | number;
	topAlbumsMonth: ListenBrainzAlbum[];
	topAlbumsWeek: ListenBrainzAlbum[];
	totalArtists: null | number;
	totalReleases: null | number;
	updated: number;
	username: string;
}>;

export type ListenBrainzListen = Readonly<{
	artist: string;
	image: string;
	listenedAt: null | number;
	name: string;
	nowPlaying: boolean;
}>;

export type ListenBrainzListensResponse = Readonly<{
	error?: boolean;
	listens: ListenBrainzListen[];
}>;

type ReleaseGroup = Readonly<{
	artist_name: string;
	caa_id?: number;
	caa_release_mbid?: string;
	release_group_name: string;
}>;

type ReleaseGroupsResponse = Readonly<{
	payload?: {
		release_groups?: ReleaseGroup[];
	};
}>;

// ListenBrainz asks clients to make at most one call per second, so build-time
// requests are spaced out. This runs rarely (during the insights pipeline), so
// the extra wait is irrelevant.
const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

// Public reads need no token. 204 means the stat has not been computed yet
// (new account / freshly linked services), so it is treated as "no data".
const request = async <T>(path: string): Promise<null | T> => {
	const response = await fetch(`${API}${path}`, { headers: { 'User-Agent': USER_AGENT } });

	if (response.status === 204) {
		return null;
	}

	if (!response.ok) {
		throw new Error(`ListenBrainz request failed: ${path} -> ${response.status}`);
	}

	return (await response.json()) as T;
};

// Cover Art Archive thumbnail, built from the release-group mapping.
export const coverArtUrl = (caaReleaseMbid?: string, caaId?: number): string =>
	caaReleaseMbid && caaId ? `https://coverartarchive.org/release/${caaReleaseMbid}/${caaId}-250.jpg` : '';

const getTopAlbums = async (range: 'month' | 'week'): Promise<ListenBrainzAlbum[]> => {
	const data = await request<ReleaseGroupsResponse>(
		`/stats/user/${USER}/release-groups?range=${range}&count=${ITEMS_LIMIT}`
	);

	return (data?.payload?.release_groups ?? []).map((item: ReleaseGroup) => ({
		artist: item.artist_name,
		image: coverArtUrl(item.caa_release_mbid, item.caa_id),
		name: item.release_group_name
	}));
};

const getListenCount = async (): Promise<null | number> => {
	const data = await request<{ payload?: { count?: number } }>(`/user/${USER}/listen-count`);

	return data?.payload?.count ?? null;
};

const getTotalArtists = async (): Promise<null | number> => {
	const data = await request<{ payload?: { total_artist_count?: number } }>(
		`/stats/user/${USER}/artists?range=all_time&count=1`
	);

	return data?.payload?.total_artist_count ?? null;
};

const getTotalReleases = async (): Promise<null | number> => {
	const data = await request<{ payload?: { total_release_count?: number } }>(
		`/stats/user/${USER}/releases?range=all_time&count=1`
	);

	return data?.payload?.total_release_count ?? null;
};

export const getListenBrainzInsights = async (): Promise<ListenBrainzInsights> => {
	log('atanas.info: Getting insights data from ListenBrainz...');

	try {
		const topAlbumsWeek = await getTopAlbums('week');
		await delay(1100);

		const topAlbumsMonth = await getTopAlbums('month');
		await delay(1100);

		const listenCount = await getListenCount();
		await delay(1100);

		const totalArtists = await getTotalArtists();
		await delay(1100);

		const totalReleases = await getTotalReleases();

		const result: ListenBrainzInsights = {
			error: false,
			listenCount,
			topAlbumsMonth,
			topAlbumsWeek,
			totalArtists,
			totalReleases,
			updated: new Date().getTime(),
			username: USER
		};

		await saveInsights(result, INSIGHTS_TYPE);

		return result;
	} catch (e: unknown) {
		console.error(e);

		const result: ListenBrainzInsights = {
			error: true,
			listenCount: null,
			topAlbumsMonth: [],
			topAlbumsWeek: [],
			totalArtists: null,
			totalReleases: null,
			updated: new Date().getTime(),
			username: USER
		};

		await saveInsights(result, INSIGHTS_TYPE);

		return result;
	}
};
