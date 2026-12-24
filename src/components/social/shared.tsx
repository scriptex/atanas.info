import type { FC } from 'react';

import type { CarouselItem } from '@components';
import { Carousel, Loader } from '@components';

type AlbumCarouselProps = {
	condition: boolean;
	items: CarouselItem[];
	period: 'month' | 'week';
};

export const dedupeByAlt = (items: CarouselItem[]): CarouselItem[] =>
	items.reduce(
		(result: CarouselItem[], item: CarouselItem) =>
			result.some(el => el.alt === item.alt) ? result : [...result, item],
		[]
	);

export const albumsToCarouselItems = <T,>(
	data: T[],
	getImage: (album: T) => string | undefined,
	getName: (album: T) => string | undefined,
	getArtist: (album: T) => string | undefined
): CarouselItem[] =>
	data
		.filter((album: T) => !!getImage(album))
		.map((album: T) => ({
			alt: getName(album),
			content: (
				<>
					<strong>{getName(album)}</strong>

					<span>{getArtist(album)}</span>
				</>
			),
			image: getImage(album) ?? ''
		}));

export const SocialAlbumCarousel: FC<Readonly<AlbumCarouselProps>> = ({
	condition,
	items,
	period
}: AlbumCarouselProps) =>
	condition ? (
		<div className="o-grid__item xs-12">
			<h3>Top albums for last {period}:</h3>

			<Carousel items={items} />
		</div>
	) : null;

export const renderRecentTracks = (loading: boolean, error: boolean, tracks: CarouselItem[]) => {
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

export const fetchRecentItems = <T,>(
	url: string,
	toItems: (response: T) => CarouselItem[] | null,
	setData: (data: CarouselItem[]) => void,
	setError: (value: boolean) => void,
	setLoading: (value: boolean) => void
): void => {
	setLoading(true);

	fetch(url)
		.then(response => response.json())
		.then((response: T) => {
			const items = toItems(response);

			setError(items === null);
			setData(items ?? []);
		})
		.catch(() => setError(true))
		.finally(() => setLoading(false));
};
