<script lang="ts">
	import MdiCamera from "~icons/mdi/camera"
	import MdiCheck from "~icons/mdi/check"

	import domtoimage from "dom-to-image"
	import { toast } from "$lib/toast.svelte"

	let copied = $state(false)
	let copiedTimer: ReturnType<typeof setTimeout> | undefined

	const onSave = async () => {
		const node = document.getElementById("receipt")
		if (!node) return
		try {
			const blob = await domtoimage.toBlob(node)
			await navigator.clipboard.write([
				new ClipboardItem({
					"image/png": blob
				})
			])
			node.animate(
				[
					{ transform: "scale(1)", filter: "brightness(1)" },
					{ transform: "scale(0.97)", filter: "brightness(1.4)", offset: 0.35 },
					{ transform: "scale(1)", filter: "brightness(1)" }
				],
				{ duration: 420, easing: "ease-out" }
			)
			copied = true
			clearTimeout(copiedTimer)
			copiedTimer = setTimeout(() => (copied = false), 1600)
			toast.show("Receipt copied to clipboard")
		} catch {
			toast.show("Failed to copy receipt")
		}
	}
</script>

<div class="flex justify-center">
	<button
		id="save"
		class="animate-shimmer mx-auto mt-5 inline-flex h-10 items-center justify-center rounded-md border border-slate-800 bg-[linear-gradient(120deg,#18181b,45%,#728bad,55%,#18181b)] bg-[length:200%_100%] px-4 font-medium text-primary-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:ring-offset-slate-50"
		class:copied
		onclick={onSave}
	>
		{#if copied}
			<MdiCheck class="mr-3" />
			Copied
		{:else}
			<MdiCamera class="mr-3" />
			Copy Bill
		{/if}
	</button>
</div>

<style scoped>
	@keyframes shimmer {
		from {
			background-position: 0 0;
		}
		to {
			background-position: -200% 0;
		}
	}

	@keyframes copy-pop {
		0% {
			transform: scale(1);
		}
		40% {
			transform: scale(1.08);
		}
		100% {
			transform: scale(1);
		}
	}

	#save {
		animation: shimmer 2s linear infinite;
	}

	#save.copied {
		animation: copy-pop 0.4s cubic-bezier(0.22, 1, 0.36, 1);
		background: #16a34a;
		border-color: #16a34a;
	}

	@media (prefers-reduced-motion: reduce) {
		#save,
		#save.copied {
			animation: none;
		}
	}
</style>
