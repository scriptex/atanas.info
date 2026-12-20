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
	totalAlbums: null | number;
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

// Count stats expose a per-range total alongside the ranked list. The widest range
// that has been computed is preferred: `all_time` and `year` return 204 for a freshly
// linked account, so today this falls through to `month`, then silently upgrades to the
// wider ranges once ListenBrainz computes them — no code change needed at that point.
const RANGE_FALLBACK = ['all_time', 'year', 'month'] as const;

type StatEntity = 'artists' | 'release-groups' | 'releases';
type StatTotalField = 'total_artist_count' | 'total_release_count' | 'total_release_group_count';

// ListenBrainz asks clients to make at most one call per second. Every request is
// therefore spaced from the previous one, no matter how many the range fallback makes.
// The pipeline runs rarely, so the extra wait is irrelevant. `resetRateLimit` clears the
// spacing at the start of a run so the first call fires immediately.
const REQUEST_DELAY = 1100;
let lastRequestAt = 0;

const delay = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

const resetRateLimit = (): void => {
	lastRequestAt = 0;
};

// Public reads need no token. 204 means the stat has not been computed yet
// (new account / freshly linked services), so it is treated as "no data".
const request = async <T>(path: string): Promise<null | T> => {
	const elapsed = Date.now() - lastRequestAt;

	if (lastRequestAt !== 0 && elapsed < REQUEST_DELAY) {
		await delay(REQUEST_DELAY - elapsed);
	}

	lastRequestAt = Date.now();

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

// Returns the first per-range total that ListenBrainz has computed, preferring the
// widest range (see RANGE_FALLBACK). `null` only when every range is still 204.
const getStatTotal = async (entity: StatEntity, field: StatTotalField): Promise<null | number> => {
	for (const range of RANGE_FALLBACK) {
		const data = await request<{ payload?: Partial<Record<StatTotalField, number>> }>(
			`/stats/user/${USER}/${entity}?range=${range}&count=1`
		);

		const count = data?.payload?.[field];

		if (typeof count === 'number') {
			return count;
		}
	}

	return null;
};

export const getListenBrainzInsights = async (): Promise<ListenBrainzInsights> => {
	log('atanas.info: Getting insights data from ListenBrainz...');

	resetRateLimit();

	try {
		const topAlbumsWeek = await getTopAlbums('week');
		const topAlbumsMonth = await getTopAlbums('month');
		const listenCount = await getListenCount();
		const totalArtists = await getStatTotal('artists', 'total_artist_count');
		const totalReleases = await getStatTotal('releases', 'total_release_count');
		const totalAlbums = await getStatTotal('release-groups', 'total_release_group_count');

		const result: ListenBrainzInsights = {
			error: false,
			listenCount,
			topAlbumsMonth,
			topAlbumsWeek,
			totalAlbums,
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
			totalAlbums: null,
			totalArtists: null,
			totalReleases: null,
			updated: new Date().getTime(),
			username: USER
		};

		await saveInsights(result, INSIGHTS_TYPE);

		return result;
	}
};
