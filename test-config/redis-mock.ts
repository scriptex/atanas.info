// The tests never talk to Redis. Loading the real client creates a long-lived
// async resource at import time, which `--detectOpenHandles` reports as an open handle.
export const createClient = () => ({
	connect: () => Promise.resolve(undefined),
	get: () => Promise.resolve(null),
	on: () => undefined,
	set: () => Promise.resolve('OK')
});
