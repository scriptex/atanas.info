import type { FC } from 'react';
import { useEffect, useState } from 'react';

import { UTCDate } from '@date-fns/utc';
import { formatDistance } from 'date-fns/formatDistance';
import type { LastFMRecentTrack, LastFMRecentTracksResponse } from 'lastfm-node-client';

import type { LastFMAlbum, LastFMInsights } from '@insights/utils';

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

const toAlbumItems = (data: LastFMAlbum[]): CarouselItem[] =>
	albumsToCarouselItems(
		data,
		album => album?.images?.[2]?.['#text'],
		album => album?.name,
		album => album?.artist
	);

const renderPlayStatus = (item: LastFMRecentTrack) => {
	if (item['@attr']?.nowplaying) {
		return <strong>Now playing</strong>;
	}

	if (item.date?.uts) {
		return <strong>{formatDistance(new UTCDate(), new UTCDate(Number(item.date.uts) * 1000))} ago</strong>;
	}

	return null;
};

const toCarouselItems = (data: LastFMRecentTrack[]): CarouselItem[] =>
	dedupeByAlt(
		data.slice(0, 30).map(item => ({
			alt: `${item.artist['#text']} - ${item.name}`,
			content: (
				<>
					<span>
						{item.artist['#text']} - {item.name}
					</span>

					{renderPlayStatus(item)}
				</>
			),
			image: item.image.at(-1)?.['#text'] ?? ''
		}))
	);

const fetchRecentTracks = (
	setData: (data: CarouselItem[]) => void,
	setError: (value: boolean) => void,
	setLoading: (value: boolean) => void
) =>
	fetchRecentItems<LastFMRecentTracksResponse>(
		'/api/last-fm',
		response => ('error' in response ? null : toCarouselItems(response.recenttracks?.track ?? [])),
		setData,
		setError,
		setLoading
	);

export const SocialMusic: FC<Readonly<{ data: LastFMInsights }>> = ({ data }) => {
	const { error, info, topAlbums, updated, weeklyAlbumChart } = data;
	const topAlbumsLength = topAlbums.length;
	const weeklyAlbumChartLength = weeklyAlbumChart.length;
	const hasNoData = topAlbumsLength + weeklyAlbumChartLength === 0;

	const [recentTracks, setRecentTracks] = useState<CarouselItem[]>([]);
	const [recentTracksError, setRecentTracksError] = useState(false);
	const [recentTracksLoading, setRecentTracksLoading] = useState(false);

	useEffect(() => {
		fetchRecentTracks(setRecentTracks, setRecentTracksError, setRecentTracksLoading);
	}, []);

	return error || hasNoData ? null : (
		<>
			<header className="c-section__header">
				<h2>
					<ExternalLink href="https://www.last.fm/user/scriptex">Last.FM</ExternalLink> statistics
					<small>Updated at {formatDate(updated, 'dd MMM yyyy HH:mm:ss')} UTC</small>
				</h2>
			</header>

			{info?.user && (
				<div className="c-section--stats">
					<StatsEntry
						data={[
							{ index: 0, title: 'Last.FM username', value: info.user.name },
							{ index: 1, title: 'Total albums', value: info.user.album_count },
							{ index: 2, title: 'Total artists', value: info.user.artist_count },
							{ index: 3, title: 'Total plays', value: info.user.playcount },
							{ index: 4, title: 'Total tracks', value: info.user.track_count },
							{
								index: 5,
								title: 'Listening since',
								value: formatDate(info.user.registered['#text'] * 1000, 'yyyy')
							}
						]}
						title=""
					/>
				</div>
			)}

			<div className="c-section__entry">
				<div className="o-shell">
					<div className="o-grid">
						<SocialAlbumCarousel
							condition={weeklyAlbumChartLength > 0}
							items={toAlbumItems(weeklyAlbumChart)}
							period="week"
						/>

						<SocialAlbumCarousel
							condition={topAlbumsLength > 0}
							items={toAlbumItems(topAlbums)}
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

export default SocialMusic;
