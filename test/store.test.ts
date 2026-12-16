import { test } from "node:test"
import assert from "node:assert/strict"
import { get } from "svelte/store"
import { billing } from "../src/lib/store.ts"

const reset = () => billing.set({ people: [], items: [] })

test("add person, add item, toggle assignee", () => {
	reset()
	billing.addPerson()
	billing.addItem()
	const person = get(billing).people[0]
	const item = get(billing).items[0]

	billing.toggleAssignee(item.id, person.id)
	assert.deepEqual(get(billing).items[0].assignees, [person.id])

	billing.toggleAssignee(item.id, person.id)
	assert.deepEqual(get(billing).items[0].assignees, [])
})

test("removePerson strips the id from every item", () => {
	reset()
	billing.addPerson()
	billing.addPerson()
	billing.addItem()
	const [a, b] = get(billing).people
	const item = get(billing).items[0]
	billing.toggleAssignee(item.id, a.id)
	billing.toggleAssignee(item.id, b.id)

	billing.removePerson(a.id)
	assert.deepEqual(
		get(billing).people.map((p) => p.id),
		[b.id]
	)
	assert.deepEqual(get(billing).items[0].assignees, [b.id])
})

test("setItems replaces items, clears assignees, keeps people", () => {
	reset()
	billing.addPerson()
	billing.addItem()
	const person = get(billing).people[0]
	billing.toggleAssignee(get(billing).items[0].id, person.id)

	billing.setItems([
		{ product: "Nasi Goreng", price: 50000 },
		{ product: "Es Teh", price: 5000 }
	])
	const state = get(billing)
	assert.equal(state.people.length, 1)
	assert.deepEqual(
		state.items.map((i) => ({ product: i.product, price: i.price, assignees: i.assignees })),
		[
			{ product: "Nasi Goreng", price: 50000, assignees: [] },
			{ product: "Es Teh", price: 5000, assignees: [] }
		]
	)
})
