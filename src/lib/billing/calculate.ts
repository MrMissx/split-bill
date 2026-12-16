import type { BillingSchema } from "$lib/store"

export interface PersonTotal {
	name: string
	items: { product: string; price: number; shared: number }[]
	subTotal: number
	discount: number
	service: number
	total: number
}

export interface BillingTotals {
	complete: boolean
	discount: number
	subtotal: number
	service: number
	grandTotal: number
	people: PersonTotal[]
}

// ponytail: largest remainder allocator. Keeps whole-IDR amounts summing exactly to
// `total`. Ceiling: O(n log n) per call, fine for a bill. Upgrade path: none needed.
const allocate = (total: number, weights: number[]): number[] => {
	const sum = weights.reduce((acc, weight) => acc + weight, 0)
	if (sum <= 0) return weights.map(() => 0)

	const floors = weights.map((weight) => Math.floor((total * weight) / sum))
	const remainder = Math.round(total - floors.reduce((acc, value) => acc + value, 0))
	const order = weights
		.map((weight, index) => ({ index, frac: (total * weight) / sum - floors[index] }))
		.sort((a, b) => b.frac - a.frac)
		.slice(0, Math.max(remainder, 0))

	for (const { index } of order) floors[index] += 1
	return floors
}

export const calculateTotals = (
	bill: BillingSchema,
	discountInput: number | undefined,
	serviceInput: number | undefined
): BillingTotals => {
	const personIds = new Set(bill.people.map((person) => person.id))
	const items = bill.items.map((item) => ({
		product: item.product,
		price: Math.max(item.price ?? 0, 0),
		assignees: [...new Set(item.assignees)].filter((id) => personIds.has(id))
	}))

	const subtotal = items.reduce((acc, item) => acc + item.price, 0)
	const complete = items.every((item) => item.assignees.length > 0)

	// Split each item evenly among its assignees, then roll shares up per person.
	const perPerson = new Map<string, { product: string; price: number; shared: number }[]>()
	const personSubtotals = new Map<string, number>(bill.people.map((person) => [person.id, 0]))
	for (const item of items) {
		const shares = allocate(
			item.price,
			item.assignees.map(() => 1)
		)
		item.assignees.forEach((personId, index) => {
			const entries = perPerson.get(personId) ?? []
			entries.push({ product: item.product, price: shares[index], shared: item.assignees.length })
			perPerson.set(personId, entries)
			personSubtotals.set(personId, (personSubtotals.get(personId) ?? 0) + shares[index])
		})
	}

	// Clamp: a discount can never push the grand total below zero, and blank input is not -0.
	const discount = Math.min(Math.abs(discountInput || 0), subtotal)
	const service = Math.abs(serviceInput || 0)
	const grandTotal = subtotal - discount + service

	// Subtotal 0 means every person weighs the same instead of dividing by zero.
	const weights = bill.people.map((person) => personSubtotals.get(person.id) ?? 0)
	const effectiveWeights = weights.some((weight) => weight > 0) ? weights : bill.people.map(() => 1)

	const discountShares = allocate(discount, effectiveWeights)
	const serviceShares = allocate(service, effectiveWeights)
	const totalShares = allocate(grandTotal, effectiveWeights)

	return {
		complete,
		discount,
		subtotal,
		service,
		grandTotal,
		people: bill.people.map((person, index) => ({
			name: person.name,
			items: perPerson.get(person.id) ?? [],
			subTotal: personSubtotals.get(person.id) ?? 0,
			// `|| 0` normalises -0, which Intl.NumberFormat renders as "-Rp 0".
			discount: -discountShares[index] || 0,
			service: serviceShares[index],
			total: totalShares[index]
		}))
	}
}
