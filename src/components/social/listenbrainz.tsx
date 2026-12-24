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
import { Carousel, ExternalLink, Loader, StatsEntry } from '@components';

import { formatDate } from '@scripts/shared';

type CarouselProps = {
	condition: boolean;
	data: ListenBrainzAlbum[];
	period: 'month' | 'week';
};

const filteredAlbums = (data: ListenBrainzAlbum[]): CarouselItem[] =>
	data
		.filter((album: ListenBrainzAlbum) => !!album?.image)
		.map((album: ListenBrainzAlbum) => ({
			alt: album.name,
			content: (
				<>
					<strong>{album.name}</strong>

					<span>{album.artist}</span>
				</>
			),
			image: album.image
		}));

const ListenBrainzCarousel: FC<Readonly<CarouselProps>> = ({ condition, data, period }: CarouselProps) =>
	condition ? (
		<div className="o-grid__item xs-12">
			<h3>Top albums for last {period}:</h3>

			<Carousel items={filteredAlbums(data)} />
		</div>
	) : null;

const renderListenStatus = (item: ListenBrainzListen) => {
	if (item.nowPlaying) {
		return <strong>Now playing</strong>;
	}

	if (item.listenedAt) {
		return <strong>{formatDistance(new UTCDate(), new UTCDate(item.listenedAt))} ago</strong>;
	}

	return null;
};

const renderRecentTracks = (loading: boolean, error: boolean, tracks: CarouselItem[]) => {
	if (loading && tracks.length === 0) {
		return <Loader />;
	}

	if (error) {
		return <p className="c-recent-tracks__error">Error fetching recent tracks.</p>;
	}

	if (tracks.length === 0) {
		return <p className="c-recent-tracks__empty">No recent tracks to show.</p>;
	}

	return (
		<>
			<Carousel items={tracks} />

			{loading && <Loader />}
		</>
	);
};

const toCarouselItems = (data: ListenBrainzListen[]): CarouselItem[] =>
	data
		.map((item: ListenBrainzListen) => ({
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
		.reduce(
			(result: CarouselItem[], item: CarouselItem) =>
				result.some(el => el.alt === item.alt) ? result : [...result, item],
			[]
		);

const fetchRecentListens = (
	setData: (data: CarouselItem[]) => void,
	setError: (value: boolean) => void,
	setLoading: (value: boolean) => void
) => {
	setLoading(true);

	fetch('/api/listens')
		.then(r => r.json())
		.then((r: ListenBrainzListensResponse) => {
			const hasError = !!r.error;

			setError(hasError);

			if (!r.listens?.length) {
				setData([]);
			} else {
				setData(hasError ? [] : toCarouselItems(r.listens));
			}
		})
		.catch(() => setError(true))
		.finally(() => setLoading(false));
};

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
						<ListenBrainzCarousel condition={topAlbumsWeekLength > 0} data={topAlbumsWeek} period="week" />

						<ListenBrainzCarousel
							condition={topAlbumsMonthLength > 0}
							data={topAlbumsMonth}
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
