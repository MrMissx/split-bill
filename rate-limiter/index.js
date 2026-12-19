export class RateLimiter {
	constructor(state) {
		this.state = state
	}

	async fetch(request) {
		const limit = Number(new URL(request.url).searchParams.get("limit") ?? 5)
		const window = Math.floor(Date.now() / 60000)
		const current = await this.state.storage.get("window")
		const entry = current && current.window === window ? current : { window, count: 0 }
		entry.count += 1
		await this.state.storage.put("window", entry)
		return Response.json({ success: entry.count <= limit })
	}
}

export default {
	async fetch() {
		return new Response("split-bill-rate-limiter", { status: 404 })
	}
}
