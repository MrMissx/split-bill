import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { receiptToBilling } from "../src/lib/receipt-ocr.ts"

describe("receiptToBilling", () => {
	it("maps itemized fees and keeps the legacy single-tax payload working", () => {
		const itemized = receiptToBilling({
			payment_to: "Resto Nusantara",
			items: [{ name: "Steak", quantity: 1, unit_price: 100000, total_price: 100000 }],
			fees: [
				{ name: "PB1", amount: 10000 },
				{ name: "Service Fee", amount: 5000 },
				{ name: "Order Fee", amount: 2000 }
			]
		})
		assert.deepEqual(itemized.fees, [
			{ name: "PB1", amount: 10000 },
			{ name: "Service Fee", amount: 5000 },
			{ name: "Order Fee", amount: 2000 }
		])
		assert.equal(itemized.service, 17000)

		const legacy = receiptToBilling({ tax: 5500 })
		assert.deepEqual(legacy.fees, [{ name: "Tax", amount: 5500 }])
		assert.equal(legacy.service, 5500)
	})

	it("falls back to unit price x quantity and tolerates empty payloads", () => {
		assert.deepEqual(
			receiptToBilling({ items: [{ name: "Kopi", quantity: 3, unit_price: 8000 }] }).items,
			[{ product: "Kopi", price: 24000 }]
		)
		assert.deepEqual(receiptToBilling({}), {
			title: "",
			discount: 0,
			fees: [],
			service: 0,
			items: []
		})
	})
})
