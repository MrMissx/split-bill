<script lang="ts">
	import { toast } from "$lib/toast.svelte"
</script>

{#if toast.message}
	<div
		class="fixed bottom-4 right-4 z-50 rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground shadow-lg"
		role="status"
	>
		{toast.message}
	</div>
{/if}
