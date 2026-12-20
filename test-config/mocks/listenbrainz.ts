import type { ListenBrainzInsights, ListenBrainzListensResponse } from '@insights/listenbrainz';

export const listenBrainzInsights: ListenBrainzInsights = {
	error: false,
	listenCount: 12345,
	topAlbumsMonth: [
		{
			artist: 'Test Artist',
			image: 'https://coverartarchive.org/release/00000000-0000-0000-0000-000000000000/1-250.jpg',
			name: 'Test monthly album'
		}
	],
	topAlbumsWeek: [
		{
			artist: 'Test Artist',
			image: 'https://coverartarchive.org/release/11111111-1111-1111-1111-111111111111/2-250.jpg',
			name: 'Test weekly album'
		}
	],
	totalAlbums: 1100,
	totalArtists: 1234,
	totalReleases: 1000,
	updated: 1675168164186,
	username: 'scriptex'
};

export const listenBrainzListens: ListenBrainzListensResponse = {
	listens: [
		{
			artist: 'Artist',
			image: 'https://image.com/test.png',
			listenedAt: null,
			name: 'Name',
			nowPlaying: true
		},
		{
			artist: 'Another Artist',
			image: '',
			listenedAt: 1675168164186,
			name: 'Another Name',
			nowPlaying: false
		}
	]
};
