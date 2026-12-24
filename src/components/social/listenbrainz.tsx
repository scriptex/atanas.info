import type { FC } from 'react';
import { useEffect, useState } from 'react';

import { UTCDate } from '@date-fns/utc';
import { formatDistance } from 'date-fns/formatDistance';

import type {
	ListenBrainzAlbum,
	ListenBrainzInsights,
	ListenBrainzListen,
	ListenBrainzListensResponse
} from '@insights/listenbrainz';

// Keep a copy of Carousel in `/components` until I figure out why the imported version breaks with React 19
import type { CarouselItem } from '@components';
import { ExternalLink, StatsEntry } from '@components';

import { formatDate } from '@scripts/shared';

import {
	albumsToCarouselItems,
	dedupeByAlt,
	fetchRecentItems,
	renderRecentTracks,
	SocialAlbumCarousel
} from './shared';

const toAlbumItems = (data?: ListenBrainzAlbum[]): CarouselItem[] =>
	albumsToCarouselItems(
		data ?? [],
		album => album?.image,
		album => album.name,
		album => album.artist
	);

const renderListenStatus = (item: ListenBrainzListen) => {
	if (item.nowPlaying) {
		return <strong>Now playing</strong>;
	}

	if (item.listenedAt) {
		return <strong>{formatDistance(new UTCDate(), new UTCDate(item.listenedAt))} ago</strong>;
	}

	return null;
};

const toCarouselItems = (data: ListenBrainzListen[]): CarouselItem[] =>
	dedupeByAlt(
		data.map((item: ListenBrainzListen) => ({
			alt: `${item.artist} - ${item.name}`,
			content: (
				<>
					<span>
						{item.artist} - {item.name}
					</span>

					{renderListenStatus(item)}
				</>
			),
			image: item.image
		}))
	);

const fetchRecentListens = (
	setData: (data: CarouselItem[]) => void,
	setError: (value: boolean) => void,
	setLoading: (value: boolean) => void
) =>
	fetchRecentItems<ListenBrainzListensResponse>(
		'/api/listens',
		response => (response.error ? null : toCarouselItems(response.listens ?? [])),
		setData,
		setError,
		setLoading
	);

export const SocialListenBrainz: FC<Readonly<{ data: ListenBrainzInsights }>> = ({ data }) => {
	const [recentTracks, setRecentTracks] = useState<CarouselItem[]>([]);
	const [recentTracksError, setRecentTracksError] = useState(false);
	const [recentTracksLoading, setRecentTracksLoading] = useState(false);

	useEffect(() => {
		fetchRecentListens(setRecentTracks, setRecentTracksError, setRecentTracksLoading);
	}, []);

	if (!data || data.error) {
		return null;
	}

	const { listenCount, topAlbumsMonth, topAlbumsWeek, totalAlbums, totalArtists, totalReleases, updated, username } =
		data;
	const topAlbumsMonthLength = topAlbumsMonth?.length ?? 0;
	const topAlbumsWeekLength = topAlbumsWeek?.length ?? 0;
	const hasNoData = topAlbumsMonthLength + topAlbumsWeekLength === 0 && listenCount == null;

	if (hasNoData) {
		return null;
	}

	const stats = [
		{ title: 'ListenBrainz username', value: username },
		{ title: 'Total plays', value: listenCount },
		{ title: 'Total artists', value: totalArtists },
		{ title: 'Total albums', value: totalAlbums },
		{ title: 'Total releases', value: totalReleases }
	]
		.filter(entry => entry.value != null && entry.value !== '')
		.map((entry, index) => ({ index, title: entry.title, value: entry.value as number | string }));

	return (
		<>
			<header className="c-section__header">
				<h2>
					<ExternalLink href={`https://listenbrainz.org/user/${username}/`}>ListenBrainz</ExternalLink>{' '}
					statistics
					<small>Updated at {formatDate(updated, 'dd MMM yyyy HH:mm:ss')} UTC</small>
				</h2>
			</header>

			{stats.length > 0 && (
				<div className="c-section--stats">
					<StatsEntry data={stats} title="" />
				</div>
			)}

			<div className="c-section__entry">
				<div className="o-shell">
					<div className="o-grid">
						<SocialAlbumCarousel
							condition={topAlbumsWeekLength > 0}
							items={toAlbumItems(topAlbumsWeek)}
							period="week"
						/>

						<SocialAlbumCarousel
							condition={topAlbumsMonthLength > 0}
							items={toAlbumItems(topAlbumsMonth)}
							period="month"
						/>

						<div className="o-grid__item xs-12 c-recent-tracks">
							<h3>Recent tracks:</h3>

							{renderRecentTracks(recentTracksLoading, recentTracksError, recentTracks)}
						</div>
					</div>
				</div>
			</div>
		</>
	);
};

export default SocialListenBrainz;
