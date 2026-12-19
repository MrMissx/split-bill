const OCR_ENDPOINT = "/api/ocr"
const MAX_EDGE = 1600

export interface ReceiptItem {
	name: string
	quantity?: number
	unit_price?: number
	total_price?: number
}

export interface ReceiptFee {
	name?: string
	amount?: number
}

export interface ReceiptData {
	payment_to?: string
	currency?: string
	items?: ReceiptItem[]
	fees?: ReceiptFee[]
	tax?: number // legacy single-fee field, still accepted
	discount?: number
	total_amount?: number
}

const toBlob = (file: Blob): Promise<Blob> =>
	new Promise((resolve, reject) => {
		const canvas = document.createElement("canvas")
		const bitmap = createImageBitmap(file)
		bitmap.then((img) => {
			const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
			canvas.width = Math.round(img.width * scale)
			canvas.height = Math.round(img.height * scale)
			canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height)
			img.close()
			canvas.toBlob(
				(blob) => (blob ? resolve(blob) : reject(new Error("Image encode failed"))),
				"image/jpeg",
				0.85
			)
		}, reject)
	})

/** Sends a receipt photo to our /api/ocr proxy (which calls n8n with the shared secret). */
export async function scanReceipt(file: File): Promise<ReceiptData> {
	const body = new FormData()
	body.append("data", await toBlob(file), "receipt.jpg")

	const response = await fetch(OCR_ENDPOINT, { method: "POST", body })
	if (response.status === 429) throw new Error("Too many scans. Try again in a minute.")
	if (!response.ok) throw new Error(`OCR failed: ${response.status}`)
	return response.json()
}

export interface ParsedReceipt {
	title: string
	discount: number
	fees: { name: string; amount: number }[]
	service: number
	items: { product: string; price: number }[]
}

const readFees = (data: ReceiptData): { name: string; amount: number }[] => {
	const fees = (data.fees ?? [])
		.map((fee) => ({ name: fee.name?.trim() || "Fee", amount: Math.abs(fee.amount ?? 0) }))
		.filter((fee) => fee.amount > 0)
	if (fees.length > 0) return fees
	// ponytail: legacy tax-only payloads; drop when no old OCR responses remain.
	const tax = Math.abs(data.tax ?? 0)
	return tax > 0 ? [{ name: "Tax", amount: tax }] : []
}

export const receiptToBilling = (data: ReceiptData): ParsedReceipt => {
	const fees = readFees(data)
	return {
		title: data.payment_to?.trim() ?? "",
		discount: Math.abs(data.discount ?? 0),
		fees,
		service: fees.reduce((acc, fee) => acc + fee.amount, 0),
		items: (data.items ?? []).map((item) => ({
			product: item.name,
			price: item.total_price ?? (item.unit_price ?? 0) * (item.quantity ?? 1)
		}))
	}
}
