// The tests never talk to Redis. Loading the real client creates a long-lived
// async resource at import time, which `--detectOpenHandles` reports as an open handle.
export const createClient = () => ({
	connect: async () => undefined,
	get: async () => null,
	on: () => undefined,
	set: async () => 'OK'
});
