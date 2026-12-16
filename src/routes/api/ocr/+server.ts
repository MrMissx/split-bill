import { json } from "@sveltejs/kit"
import type { RequestHandler } from "./$types"

const WEBHOOK = "https://n8n.mrmisslab.my.id/webhook/31570c57-11c2-42b7-b0d7-0ab6be81871c"
const MAX_BYTES = 10 * 1024 * 1024

export const POST: RequestHandler = async ({ request, platform }) => {
	const secret = platform?.env?.SPLITBILL_OCR_SECRET
	if (!secret) return json({ error: "OCR is not configured" }, { status: 500 })

	const input = await request.formData().catch(() => null)
	const file = input?.get("data")
	if (!(file instanceof File) || !file.type.startsWith("image/") || file.size > MAX_BYTES) {
		return json({ error: "Expected an image file up to 10MB in field 'data'" }, { status: 400 })
	}

	const body = new FormData()
	body.append("data", file, file.name || "receipt.jpg")

	const upstream = await fetch(WEBHOOK, {
		method: "POST",
		headers: { "x-ocr-secret": secret },
		body
	})
	if (!upstream.ok) return json({ error: "OCR upstream failed" }, { status: 502 })

	return json(await upstream.json())
}
