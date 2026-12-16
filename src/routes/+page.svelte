<script lang="ts">
	import { Input } from "@component/Input"
	import { Button } from "@component/Button"
	import MdiPerson from "~icons/mdi/person"
	import MdiBasket from "~icons/mdi/basket"
	import MdiTrashCanOutline from "~icons/mdi/trash-can-outline"
	import MdiAdd from "~icons/mdi/add"
	import MdiDiscount from "~icons/mdi/discount"
	import MdiDeliveryDining from "~icons/mdi/delivery-dining"
	import MdiPersonOff from "~icons/mdi/person-off"
	import MdiCamera from "~icons/mdi/camera"

	import Receipt from "@component/Receipt"
	import { billing } from "$lib/store"
	import { receiptToBilling, scanReceipt } from "$lib/receipt-ocr"
	import { toast } from "$lib/toast.svelte"

	let discount: number | undefined = $state()
	let services: number | undefined = $state()
	let title = $state("")
	let scanning = $state(false)
	let receiptInput: HTMLInputElement

	async function handleReceipt(event: Event) {
		const input = event.currentTarget as HTMLInputElement
		const file = input.files?.[0]
		input.value = ""
		if (!file) return
		scanning = true
		try {
			const parsed = receiptToBilling(await scanReceipt(file))
			title = parsed.title
			discount = parsed.discount || undefined
			services = parsed.service || undefined
			billing.setItems(parsed.items)
			toast.show("Receipt scanned")
		} catch {
			toast.show("Failed to scan receipt")
		} finally {
			scanning = false
		}
	}
</script>

<div
	class="container mx-auto flex flex-col space-y-20 py-10 sm:px-6 md:flex-row md:space-y-0 lg:px-8"
>
	<section class="w-full space-y-5">
		<div class="flex w-full max-w-sm flex-wrap gap-2">
			<Button disabled={scanning} onclick={() => receiptInput.click()}>
				<MdiCamera class="mr-2 h-4 w-4" />
				{scanning ? "Scanning…" : "Scan Receipt"}
			</Button>
			<input
				bind:this={receiptInput}
				type="file"
				accept="image/*"
				capture="environment"
				class="hidden"
				onchange={handleReceipt}
			/>
		</div>

		<div class="flex w-full max-w-sm flex-col gap-1.5">
			<p class="text-sm font-medium text-muted-foreground">Items</p>
			{#each $billing.items as item, i (item.id)}
				<div class="flex items-center gap-1.5">
					<MdiBasket class="h-7 w-7 shrink-0" />
					<div class="flex-grow space-y-1">
						<Input
							type="text"
							placeholder={`Item ${i + 1}`}
							bind:value={$billing.items[i].product}
						/>
						<Input
							startAdornment="Rp."
							type="number"
							min={0}
							placeholder="Price"
							bind:value={$billing.items[i].price}
						/>
					</div>
					<Button
						variant="destructive"
						size="icon"
						onclick={() => {
							billing.removeItem(item.id)
						}}
					>
						<MdiTrashCanOutline class="h-4 w-4" />
					</Button>
				</div>
			{/each}
			<Button size="sm" class="w-full" onclick={() => billing.addItem()}>
				<MdiAdd class="h-4 w-4" />
				Add Item
			</Button>
		</div>

		<div class="flex w-full max-w-sm flex-col gap-1.5">
			<p class="text-sm font-medium text-muted-foreground">People</p>
			{#each $billing.people as person, i (person.id)}
				<div class="flex items-center gap-1.5">
					<MdiPerson class="h-8 w-8 shrink-0" />
					<div class="flex-grow">
						<Input type="name" placeholder="John Doe" bind:value={$billing.people[i].name} />
					</div>
					<Button
						variant="destructive"
						size="icon"
						onclick={() => {
							billing.removePerson(person.id)
						}}
					>
						<MdiPersonOff class="h-5 w-8" />
					</Button>
				</div>
			{/each}
			<Button size="sm" class="w-full" onclick={() => billing.addPerson()}>
				<MdiAdd class="h-4 w-4" />
				Add Person
			</Button>
		</div>

		<div data-orientation="horizontal" role="none" class="h-[2px] w-full shrink-0 bg-border"></div>

		<div class="flex w-full max-w-sm flex-col gap-2">
			<p class="text-sm font-medium text-muted-foreground">Assign items</p>
			{#if $billing.items.length === 0}
				<p class="text-xs text-muted-foreground">Add items first.</p>
			{/if}
			{#each $billing.items as item (item.id)}
				<div
					class="space-y-2 rounded-md border p-3 {item.assignees.length === 0
						? 'border-amber-500'
						: ''}"
				>
					<div class="flex items-center justify-between gap-2 text-sm">
						<span class="truncate">{item.product || "Untitled"}</span>
						<span class="shrink-0 text-muted-foreground">{item.price ?? 0}</span>
					</div>
					{#if $billing.people.length === 0}
						<p class="text-xs text-muted-foreground">Add people first.</p>
					{:else}
						<div class="flex flex-wrap gap-1.5">
							{#each $billing.people as person (person.id)}
								{@const active = item.assignees.includes(person.id)}
								<button
									type="button"
									aria-pressed={active}
									class="rounded-full border px-3 py-1 text-xs transition-colors {active
										? 'bg-primary text-primary-foreground'
										: 'bg-background hover:bg-accent'}"
									onclick={() => billing.toggleAssignee(item.id, person.id)}
								>
									{person.name || "Unnamed"}
								</button>
							{/each}
						</div>
					{/if}
					{#if item.assignees.length === 0}
						<p class="text-xs text-amber-600">Unassigned</p>
					{/if}
				</div>
			{/each}
		</div>

		<div data-orientation="horizontal" role="none" class="h-[2px] w-full shrink-0 bg-border"></div>

		<div class="flex w-full max-w-sm flex-col gap-1.5 space-y-2">
			<div class="flex items-center gap-3">
				<MdiDiscount class="h-8 w-8" />
				<Input
					type="number"
					startAdornment="Rp."
					min={0}
					id="discount"
					placeholder="Discount"
					bind:value={discount}
				/>
			</div>
			<div class="flex items-center gap-3">
				<MdiDeliveryDining class="h-8 w-8" />
				<Input
					type="number"
					startAdornment="Rp."
					id="services"
					placeholder="Services Fee"
					bind:value={services}
				/>
			</div>
		</div>
	</section>
	<section class="w-full md:px-5">
		<Receipt {discount} {services} bind:title />
	</section>
</div>
