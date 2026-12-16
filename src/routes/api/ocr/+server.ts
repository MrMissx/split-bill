import { json } from "@sveltejs/kit"
import type { RequestHandler } from "./$types"

const WEBHOOK = "https://n8n.mrmisslab.my.id/webhook/31570c57-11c2-42b7-b0d7-0ab6be81871c"
const MAX_BYTES = 10 * 1024 * 1024

export const POST: RequestHandler = async ({ request, platform }) => {
	const secret = platform?.env?.SPLITBILL_OCR_SECRET
	if (!secret) return json({ error: "OCR is not configured" }, { status: 500 })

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
		upstream = await fetch(WEBHOOK, {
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
