import type { NextApiRequest, NextApiResponse } from 'next';

import { coverArtUrl } from '@insights/listenbrainz';
import type { ListenBrainzListen, ListenBrainzListensResponse } from '@insights/listenbrainz';

const USER = 'scriptex';
const API = 'https://api.listenbrainz.org/1';
const USER_AGENT = 'atanas.info ( https://atanas.info )';
const ITEMS_LIMIT = 30;

type TrackMetadata = Readonly<{
	artist_name?: string;
	mbid_mapping?: {
		caa_id?: number;
		caa_release_mbid?: string;
	};
	track_name?: string;
}>;

type Listen = Readonly<{
	listened_at?: number;
	track_metadata?: TrackMetadata;
}>;

type ListensPayload = Readonly<{
	payload?: {
		listens?: Listen[];
	};
}>;

const get = async <T>(path: string): Promise<T> =>
	fetch(`${API}${path}`, { headers: { 'User-Agent': USER_AGENT } }).then(response => response.json() as Promise<T>);

const mapListen = (listen: Listen, nowPlaying: boolean): ListenBrainzListen => ({
	artist: listen.track_metadata?.artist_name ?? '',
	image: coverArtUrl(
		listen.track_metadata?.mbid_mapping?.caa_release_mbid,
		listen.track_metadata?.mbid_mapping?.caa_id
	),
	listenedAt: nowPlaying || !listen.listened_at ? null : listen.listened_at * 1000,
	name: listen.track_metadata?.track_name ?? '',
	nowPlaying
});

export default async function handler(
	_: NextApiRequest,
	res: NextApiResponse<ListenBrainzListensResponse>
): Promise<void> {
	try {
		const [playingNow, recent] = await Promise.all([
			get<ListensPayload>(`/user/${USER}/playing-now`),
			get<ListensPayload>(`/user/${USER}/listens?count=${ITEMS_LIMIT}`)
		]);

		const nowPlaying = (playingNow.payload?.listens ?? []).map((listen: Listen) => mapListen(listen, true));
		const listens = (recent.payload?.listens ?? []).map((listen: Listen) => mapListen(listen, false));

		res.json({ listens: [...nowPlaying, ...listens] });
	} catch (error: unknown) {
		console.error(error);

		res.json({ error: true, listens: [] });
	}
}
