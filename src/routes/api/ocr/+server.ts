import { json } from "@sveltejs/kit"
import type { RequestHandler } from "./$types"

const MAX_BYTES = 10 * 1024 * 1024
const PER_IP_LIMIT = 5
const GLOBAL_LIMIT = 30

const allow = async (namespace: RateLimitNamespace, key: string, limit: number) => {
	const stub = namespace.get(namespace.idFromName(key))
	const response = await stub.fetch(`https://rate-limit/check?limit=${limit}`)
	if (!response.ok) return true
	return ((await response.json()) as { success?: boolean }).success !== false
}

export const POST: RequestHandler = async ({ request, platform }) => {
	const secret = platform?.env?.SPLITBILL_OCR_SECRET
	const webhook = platform?.env?.SPLITBILL_OCR_WEBHOOK
	if (!secret || !webhook) return json({ error: "OCR is not configured" }, { status: 500 })

	const limiter = platform?.env?.OCR_RATE_LIMIT
	if (limiter) {
		const ip = request.headers.get("cf-connecting-ip") ?? "unknown"
		const [ipAllowed, globalAllowed] = await Promise.all([
			allow(limiter, `ip:${ip}`, PER_IP_LIMIT),
			allow(limiter, "global", GLOBAL_LIMIT)
		])
		if (!ipAllowed || !globalAllowed) {
			return json(
				{ error: "Too many scans. Try again in a minute." },
				{ status: 429, headers: { "retry-after": "60" } }
			)
		}
	}

	// Buffer the multipart body: workerd locks File streams from request.formData(),
	// and a one-time stream body cannot be re-sent if fetch has to follow a redirect.
	const contentType = request.headers.get("content-type") ?? ""
	if (!contentType.startsWith("multipart/form-data")) {
		return json(
			{ error: "Expected multipart/form-data with an image in field 'data'" },
			{ status: 400 }
		)
	}
	const length = Number(request.headers.get("content-length") ?? 0)
	if (length > MAX_BYTES) return json({ error: "Image must be 10MB or smaller" }, { status: 413 })
	const body = await request.arrayBuffer()

	let upstream: Response
	try {
		upstream = await fetch(webhook, {
			method: "POST",
			headers: { "x-ocr-secret": secret, "content-type": contentType },
			body
		})
	} catch (error) {
		return json({ error: `OCR fetch error: ${error}` }, { status: 502 })
	}
	if (!upstream.ok) {
		return json({ error: `OCR upstream failed: ${upstream.status}` }, { status: 502 })
	}

	const text = await upstream.text()
	try {
		return json(JSON.parse(text))
	} catch {
		return json({ error: "OCR bad response" }, { status: 502 })
	}
}
