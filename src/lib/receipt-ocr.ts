import type { ItemSchema } from "$lib/store"

const WEBHOOK = "https://n8n.mrmisslab.my.id/webhook/31570c57-11c2-42b7-b0d7-0ab6be81871c"
const MAX_EDGE = 1600

export interface ReceiptItem {
	name: string
	quantity?: number
	unit_price?: number
	total_price?: number
}

export interface ReceiptData {
	payment_to?: string
	currency?: string
	items?: ReceiptItem[]
	tax?: number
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

/** Sends a receipt photo to the n8n Receipt OCR workflow and returns its parsed fields. */
export async function scanReceipt(file: File): Promise<ReceiptData> {
	const body = new FormData()
	body.append("data", await toBlob(file), "receipt.jpg")

	const response = await fetch(WEBHOOK, { method: "POST", body })
	if (!response.ok) throw new Error(`OCR failed: ${response.status}`)
	return response.json()
}

export interface ParsedReceipt {
	title: string
	discount: number
	service: number
	items: ItemSchema[]
}

// ponytail: tax is folded into the app's single service-fee field, and all receipt
// items land on one payer. Add split-by-item support when someone asks for it.
export const receiptToBilling = (data: ReceiptData): ParsedReceipt => ({
	title: data.payment_to?.trim() ?? "",
	discount: Math.abs(data.discount ?? 0),
	service: Math.abs(data.tax ?? 0),
	items: (data.items ?? []).map((item) => ({
		product: item.name,
		price: item.total_price ?? (item.unit_price ?? 0) * (item.quantity ?? 1)
	}))
})
