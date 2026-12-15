import { SocialListenBrainz } from '@components';

import { mockFetch, snapshotTest } from '@test-config/helpers';
import { listenBrainzInsights, listenBrainzListens } from '@test-config/mocks';

mockFetch(() => listenBrainzListens);

snapshotTest(() => <SocialListenBrainz data={listenBrainzInsights} />, undefined, 'SocialListenBrainz');

snapshotTest(
	() => <SocialListenBrainz data={{ ...listenBrainzInsights, topAlbumsMonth: [], topAlbumsWeek: [] }} />,
	undefined,
	'SocialListenBrainz'
);

snapshotTest(
	() => <SocialListenBrainz data={{ ...listenBrainzInsights, error: true }} />,
	undefined,
	'SocialListenBrainz'
);

snapshotTest(
	() => (
		<SocialListenBrainz
			data={{
				...listenBrainzInsights,
				listenCount: null,
				topAlbumsMonth: [],
				topAlbumsWeek: []
			}}
		/>
	),
	undefined,
	'SocialListenBrainz'
);
