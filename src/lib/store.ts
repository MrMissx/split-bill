import { writable, type Writable } from "svelte/store"

type Maybe<T> = T | null | undefined

export interface ItemSchema {
	id: string
	product: string
	price: Maybe<number>
	assignees: string[]
}

export interface PersonSchema {
	id: string
	name: string
}

export interface BillingSchema {
	people: PersonSchema[]
	items: ItemSchema[]
}

const billingState: Writable<BillingSchema> = writable({ people: [], items: [] })

const uid = () => crypto.randomUUID()

export const billing = {
	subscribe: billingState.subscribe,
	set: billingState.set,
	update: billingState.update,

	addPerson: () => {
		billingState.update((state) => ({
			...state,
			people: [...state.people, { id: uid(), name: "" }]
		}))
	},

	removePerson: (id: string) => {
		billingState.update((state) => ({
			people: state.people.filter((person) => person.id !== id),
			items: state.items.map((item) => ({
				...item,
				assignees: item.assignees.filter((assignee) => assignee !== id)
			}))
		}))
	},

	addItem: () => {
		billingState.update((state) => ({
			...state,
			items: [
				...state.items,
				{ id: uid(), product: `Item ${state.items.length + 1}`, price: null, assignees: [] }
			]
		}))
	},

	removeItem: (id: string) => {
		billingState.update((state) => ({
			...state,
			items: state.items.filter((item) => item.id !== id)
		}))
	},

	toggleAssignee: (itemId: string, personId: string) => {
		billingState.update((state) => ({
			...state,
			items: state.items.map((item) =>
				item.id === itemId
					? {
							...item,
							assignees: item.assignees.includes(personId)
								? item.assignees.filter((id) => id !== personId)
								: [...item.assignees, personId]
						}
					: item
			)
		}))
	},

	/** OCR: replace items (fresh, unassigned), keep people. */
	setItems: (items: { product: string; price: Maybe<number> }[]) => {
		billingState.update((state) => ({
			...state,
			items: items.map((item) => ({ id: uid(), ...item, assignees: [] }))
		}))
	}
}
