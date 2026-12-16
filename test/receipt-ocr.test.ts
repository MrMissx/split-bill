import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { receiptToBilling } from "../src/lib/receipt-ocr.ts"

describe("receiptToBilling", () => {
	it("maps items, discount, tax and merchant title", () => {
		const result = receiptToBilling({
			payment_to: "Warung Bu Sri",
			items: [
				{ name: "Nasi Goreng", quantity: 2, unit_price: 25000, total_price: 50000 },
				{ name: "Es Teh", quantity: 1, unit_price: 5000 }
			],
			tax: 5500,
			discount: 10000,
			total_amount: 50500
		})
		assert.equal(result.title, "Warung Bu Sri")
		assert.equal(result.discount, 10000)
		assert.equal(result.service, 5500)
		assert.deepEqual(result.items, [
			{ product: "Nasi Goreng", price: 50000 },
			{ product: "Es Teh", price: 5000 }
		])
	})

	it("falls back to unit price x quantity and tolerates empty payloads", () => {
		assert.deepEqual(
			receiptToBilling({ items: [{ name: "Kopi", quantity: 3, unit_price: 8000 }] }).items,
			[{ product: "Kopi", price: 24000 }]
		)
		assert.deepEqual(receiptToBilling({}), { title: "", discount: 0, service: 0, items: [] })
	})
})
