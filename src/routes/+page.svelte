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
	import { biling } from "$lib/store"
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
			biling.set([
				{
					name: parsed.title || "Receipt",
					bills: parsed.items.length ? parsed.items : [{ product: "Item 1", price: null }]
				}
			])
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
		{#each $biling as payer, i}
			<div class="flex w-full max-w-sm flex-col gap-1.5">
				<div class="flex items-center gap-[0.640rem]">
					<MdiPerson class="h-8 w-8" />
					<div class="flex w-full gap-1.5">
						<Input type="name" id="name" placeholder="John Doe" bind:value={$biling[i].name} />
						<Button
							variant="destructive"
							class="w-[3.2rem]"
							size="icon"
							onclick={() => biling.removePayer(i)}
						>
							<MdiPersonOff class="h-5 w-8" />
						</Button>
					</div>
				</div>

				<div class="flex items-start gap-3">
					<MdiBasket class="h-7 w-7" />
					<div class="w-full space-y-3">
						{#each payer.bills.keys() as billIndex}
							<div class="flex items-center gap-1.5">
								<div class="flex-grow space-y-1">
									<Input
										type="text"
										id="item"
										placeholder={`Item ${billIndex + 1}`}
										bind:value={$biling[i].bills[billIndex].product}
									/>
									<Input
										startAdornment="Rp."
										type="number"
										min={0}
										id="price"
										placeholder="Price"
										bind:value={$biling[i].bills[billIndex].price}
									/>
								</div>
								<Button
									variant="destructive"
									size="icon"
									disabled={payer.bills.length === 1}
									onclick={() => {
										biling.removeItem(i, billIndex)
									}}
								>
									<MdiTrashCanOutline class="h-4 w-4" />
								</Button>
							</div>
						{/each}
						<Button
							size="sm"
							class="w-full"
							onclick={() => {
								biling.addItem(i)
							}}
						>
							<MdiAdd class="h-4 w-4" />
						</Button>
						<div
							data-orientation="horizontal"
							role="none"
							class="h-[1.5px] w-full shrink-0 bg-border"
						></div>
					</div>
				</div>
			</div>
		{/each}
		<div class="flex flex-wrap gap-2">
			<Button onclick={biling.addPayer}>Add Person</Button>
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
