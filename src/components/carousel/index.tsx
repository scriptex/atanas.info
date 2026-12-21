import type { CSSProperties, FC, ReactNode, Ref } from 'react';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';

import Image from 'next/image';

import TouchSweep from 'touchsweep';

export type CarouselItem = Readonly<{
	alt?: string;
	content: ReactNode;
	image: string;
	onClick?: () => void;
}>;

export type DecoratedCarouselItem = CarouselItem & Readonly<{ id: string }>;

export type CarouselProps = Readonly<{
	classNamePrefix?: string;
	items: CarouselItem[];
	itemWidth?: number;
	nextButtonContent?: ReactNode | string;
	prevButtonContent?: ReactNode | string;
	ref?: Ref<CarouselRef>;
	showControls?: boolean;
	slideOnClick?: boolean;
}>;

export type CarouselRef = Readonly<{
	getItems: () => DecoratedCarouselItem[];
	getSelectedIndex: () => number;
	next: () => void;
	prev: () => void;
	setSelectedIndex: (index: number) => void;
}>;

export const Carousel: FC<CarouselProps> = forwardRef(
	(
		{
			classNamePrefix = 'carousel',
			items,
			itemWidth = 210,
			nextButtonContent = 'Next',
			prevButtonContent = 'Previous',
			showControls = true,
			slideOnClick = false
		}: CarouselProps,
		CarouselRef
	) => {
		const data: DecoratedCarouselItem[] = useMemo(
			() =>
				items.map((item, index) => {
					const existingId = (item as unknown as DecoratedCarouselItem).id;

					// Derive a stable, content-based id instead of a random uuid. Parents that
					// poll (recent tracks, album stats) pass a freshly built items array on every
					// render; a random id here changed the React key each time, remounting every
					// slide and forcing next/image to re-download each cover — the visible
					// "refresh"/flicker and the occasional cover that never finished loading.
					const signature = `${item.alt ?? ''}|${item.image}`;

					return {
						...item,
						id: existingId ?? (item.alt || item.image ? signature : `carousel-${index}`)
					};
				}),
			[items]
		);

		const len = useMemo(() => data.length, [data.length]);
		const theta = useMemo(() => 360 / len, [len]);

		const radius = useMemo(() => Math.round(itemWidth / 2 / Math.tan(Math.PI / len)), [itemWidth, len]);

		const ref = useRef<HTMLDivElement>(null);
		const [selectedIndex, setSelectedIndex] = useState(0);

		const getSlideStyle = useCallback(
			(index: number): CSSProperties => {
				const style: CSSProperties = {
					background: 'url(images/icons/splash.png) no-repeat 50% 50% / cover'
				};

				if (index < len) {
					const cellAngle = theta * index;

					style.opacity = 1;
					style.transform = `rotateY(${cellAngle}deg) translateZ(${radius}px)`;
				} else {
					style.opacity = 0;
					style.transform = 'none';
				}

				return style;
			},
			[len, radius, theta]
		);

		const getItemStyle = useCallback((): CSSProperties => {
			const angle = theta * selectedIndex * -1;

			return {
				transform: `translateZ(${-1 * radius}px) rotateY(${angle}deg)`
			};
		}, [radius, selectedIndex, theta]);

		const getClassName = useCallback(
			(parts: string | string[]) =>
				Array.isArray(parts)
					? parts.map((part: string) => `${classNamePrefix}${part}`).join(' ')
					: `${classNamePrefix}${parts}`,
			[classNamePrefix]
		);

		const prev = useCallback(() => setSelectedIndex(selectedIndex - 1), [selectedIndex]);

		const next = useCallback(() => setSelectedIndex(selectedIndex + 1), [selectedIndex]);

		useEffect(() => {
			const area = ref?.current;
			const touchsweep = new TouchSweep(area ?? undefined);

			area?.addEventListener('swipeleft', next);
			area?.addEventListener('swiperight', prev);

			return () => {
				touchsweep.unbind();

				area?.removeEventListener('swipeleft', next);
				area?.removeEventListener('swiperight', prev);
			};
		});

		useImperativeHandle(CarouselRef, (): CarouselRef => ({
			getItems: () => data,
			getSelectedIndex: () => selectedIndex,
			next,
			prev,
			setSelectedIndex: (index: number) => setSelectedIndex(index)
		}));

		return (
			<>
				<div className={getClassName('')} ref={ref}>
					<div className={getClassName('__container')} style={getItemStyle()}>
						{data.map((item: DecoratedCarouselItem, index: number) => (
							<div // NOSONAR
								className={getClassName('__slide')}
								key={item.id}
								onClick={() => {
									if (item.onClick) item.onClick();

									if (slideOnClick) setSelectedIndex(index);
								}}
								style={getSlideStyle(index)}
							>
								{item.image && (
									<Image
										alt={item.alt ?? ''}
										height={300}
										loading="eager"
										src={item.image}
										unoptimized
										width={300}
									/>
								)}

								<div className={getClassName('__slide-overlay')}>{item.content}</div>
							</div>
						))}
					</div>
				</div>

				{showControls && (
					<div className={getClassName('__controls')}>
						<button className={getClassName(['__control', '__control--prev'])} onClick={prev}>
							{prevButtonContent}
						</button>

						<button className={getClassName(['__control', '__control--next'])} onClick={next}>
							{nextButtonContent}
						</button>
					</div>
				)}
			</>
		);
	}
);

export default Carousel;
