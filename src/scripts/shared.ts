import type { RefObject } from 'react';
import { useEffect, useMemo, useState } from 'react';

import { useSearchParams } from 'next/navigation';

import { UTCDate } from '@date-fns/utc';
import { format } from 'date-fns/format';

import type { Project } from '@data/projects';

export type Theme = 'dark' | 'light';
export type Ref<T> = RefObject<null | T>;
export type PaginationData<T> = {
	items: T[][] | undefined;
	menu: Project[] | undefined;
};

export const INLINE_SPRITE_ICONS = new Set(['svg-parcel', 'svg-posthtml', 'svg-vuepress']);

export const spriteHref = (id: string): string => (INLINE_SPRITE_ICONS.has(id) ? `#${id}` : `/sprite.svg#${id}`);

export const CLOUDINARY_FOLDER = 'atanas-info';

// Image folders hosted on Cloudinary to keep them off Vercel
export const CLOUDINARY_FOLDERS = ['web-apps', 'automotive-apps', 'mobile-apps', 'unsplash'];

export const cloudinaryUrl = (path: string): string => {
	const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
	const match = /^\/images\/([^/]+)\/(.+)\.[a-z0-9]+$/i.exec(path);

	if (!cloud || !match || !CLOUDINARY_FOLDERS.includes(match[1])) {
		return path;
	}

	return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto/${CLOUDINARY_FOLDER}/${match[1]}/${match[2]}`;
};

export const formatDate = (date: number | string, formatter = 'dd MMM yyyy'): string => {
	if (!date) {
		return '';
	}

	return format(new UTCDate(date), formatter);
};

export const setThemeClassName = (theme: Theme): void => {
	const { classList } = document.documentElement;

	classList.remove('theme-dark');
	classList.remove('theme-light');
	classList.add(`theme-${theme}`);
};

export const onThemeChange = (callback: (e: MediaQueryListEvent) => void): void => {
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', callback);
	window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', callback);
};

export const waitForElement = (selector: string): Promise<Element | null> =>
	new Promise(resolve => {
		if (document.querySelector(selector)) {
			return resolve(document.querySelector(selector));
		}

		const observer = new MutationObserver(() => {
			if (document.querySelector(selector)) {
				resolve(document.querySelector(selector));
				observer.disconnect();
			}
		});

		observer.observe(document.body, {
			childList: true,
			subtree: true
		});
	});

export const composeClassName = (main: string, modifiers: string[], optional: Array<string | undefined> = []): string =>
	[main, ...modifiers.filter(Boolean).map((modifier: string) => `${main}--${modifier}`), ...optional]
		.filter(Boolean)
		.join(' ');

export const useNetworkState = (): boolean => {
	const [online, setOnline] = useState(true);

	useEffect(() => {
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setOnline(navigator.onLine);
	}, []);

	return online;
};

export const log = (message: string): void => {
	if (process.env.JEST_WORKER_ID) {
		return;
	}

	console.log(message);
};

export const usePagination = <T>(data: T[], size = 10): PaginationData<T> => {
	const mappedData = data.map((item, index) => ({ ...item, index }));

	const items = useMemo(
		() =>
			[...new Array(Math.ceil(mappedData.length / size))].map((_, i) =>
				mappedData.slice(size * i, size + size * i)
			),
		[mappedData, size]
	);

	return {
		items,
		menu: items?.map((_, i) => ({
			description: '',
			index: i,
			title: (i + 1).toString(),
			url: ''
		}))
	};
};

export const useCurrentPageParam = (): number => {
	const params = useSearchParams();
	const page = useMemo(() => {
		const pageFromParams = params?.get('page');

		if (!pageFromParams) {
			return 1;
		}

		const pageToNumber = Number(pageFromParams);

		if (Number.isNaN(Number(pageToNumber))) {
			return 1;
		}

		return pageToNumber;
	}, [params]);

	return page;
};

export const getHoliday = () => {
	const today = new Date();
	const day = today.getDate();
	const month = today.getMonth();

	if (month === 9 && day === 31) {
		return 'halloween';
	}

	if (month === 11 && day >= 24 && day <= 26) {
		return 'winter';
	}

	return undefined;
};
