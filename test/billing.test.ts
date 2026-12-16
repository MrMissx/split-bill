import { test } from "node:test"
import assert from "node:assert/strict"
import { calculateTotals } from "../src/lib/billing/calculate.ts"
import type { BillingSchema, ItemSchema, PersonSchema } from "../src/lib/store.ts"

const person = (id: string, name = id.toUpperCase()): PersonSchema => ({ id, name })
const item = (id: string, price: number | null, assignees: string[]): ItemSchema => ({
	id,
	product: `Item ${id}`,
	price,
	assignees
})
const bill = (people: PersonSchema[], items: ItemSchema[]): BillingSchema => ({ people, items })

const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0)
const peopleSum = (r: ReturnType<typeof calculateTotals>, key: "total" | "service" | "discount") =>
	sum(r.people.map((p) => p[key]))

test("shared item is split evenly with exact whole-IDR remainder", () => {
	const r = calculateTotals(
		bill([person("a"), person("b"), person("c")], [item("1", 10000, ["a", "b", "c"])]),
		0,
		0
	)
	assert.equal(r.complete, true)
	assert.deepEqual(
		r.people.map((p) => p.subTotal),
		[3334, 3333, 3333]
	)
	assert.ok(r.people.every((p) => p.items[0].shared === 3))
	assert.equal(peopleSum(r, "total"), r.grandTotal)
})

test("items assigned to different groups roll up per person", () => {
	const r = calculateTotals(
		bill(
			[person("a"), person("b"), person("c")],
			[item("1", 10000, ["a", "b", "c"]), item("2", 5000, ["a", "b"])]
		),
		0,
		1000
	)
	assert.deepEqual(
		r.people.map((p) => p.subTotal),
		[5834, 5833, 3333]
	)
	assert.equal(r.subtotal, 15000)
	assert.equal(r.grandTotal, 16000)
	assert.equal(peopleSum(r, "total"), r.grandTotal)
	assert.equal(peopleSum(r, "service"), r.service)
})

test("receipt is incomplete until every item has a valid assignee", () => {
	const base = bill([person("a")], [item("1", 10000, ["a"]), item("2", 5000, [])])
	const incomplete = calculateTotals(base, 0, 0)
	assert.equal(incomplete.complete, false)
	assert.equal(incomplete.people[0].subTotal, 10000)

	const complete = calculateTotals(
		bill([person("a")], [item("1", 10000, ["a"]), item("2", 5000, ["a"])]),
		0,
		0
	)
	assert.equal(complete.complete, true)

	const stale = calculateTotals(bill([person("a")], [item("1", 10000, ["ghost"])]), 0, 0)
	assert.equal(stale.complete, false)
})

test("no people and no items is an empty, complete bill", () => {
	const r = calculateTotals(bill([], []), undefined, undefined)
	assert.equal(r.complete, true)
	assert.deepEqual(r.people, [])
	assert.equal(r.grandTotal, 0)
})

test("discount is clamped to the subtotal, never negative total", () => {
	const r = calculateTotals(
		bill([person("a"), person("b")], [item("1", 50000, ["a", "b"]), item("2", 50000, ["a", "b"])]),
		200000,
		0
	)
	assert.equal(r.subtotal, 100000)
	assert.equal(r.grandTotal, 0)
	assert.ok(r.people.every((p) => p.total >= 0))
})

test("negative prices are treated as zero", () => {
	const r = calculateTotals(
		bill([person("a"), person("b")], [item("1", -5000, ["a"]), item("2", 20000, ["b"])]),
		0,
		0
	)
	assert.equal(r.subtotal, 20000)
	assert.equal(r.people[0].total, 0)
	assert.equal(peopleSum(r, "total"), r.grandTotal)
})

test("blank inputs do not render as negative zero", () => {
	const r = calculateTotals(bill([person("a")], [item("1", 10000, ["a"])]), undefined, undefined)
	assert.equal(r.discount, 0)
	assert.ok(!Object.is(r.discount, -0))
	assert.equal(r.grandTotal, 10000)
})

test("an all-zero bill renders no negative zero anywhere", () => {
	const r = calculateTotals(
		bill([person("a"), person("b")], [item("1", 0, ["a"]), item("2", 0, ["b"])]),
		5000,
		5000
	)
	for (const value of [r.discount, r.grandTotal, ...r.people.map((p) => p.discount)]) {
		assert.ok(!Object.is(value, -0), `got -0 from ${JSON.stringify(value)}`)
	}
})
