<script lang="ts">
	import type { HTMLButtonAttributes } from "svelte/elements"
	import type { Snippet } from "svelte"
	import { cn } from "$lib/utils"

	type Props = {
		variant?: "default" | "destructive"
		size?: "default" | "sm" | "icon"
		class?: string
		disabled?: boolean
		onclick?: HTMLButtonAttributes["onclick"]
		children: Snippet
	}
	let {
		variant = "default",
		size = "default",
		class: className,
		disabled,
		onclick,
		children
	}: Props = $props()

	const variants = {
		default: "bg-primary text-primary-foreground hover:bg-primary/90",
		destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90"
	}
	const sizes = { default: "h-10 px-4 py-2", sm: "h-9 rounded-md px-3", icon: "h-10 w-10" }
</script>

<button
	type="button"
	class={cn(
		"inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
		variants[variant],
		sizes[size],
		className
	)}
	{disabled}
	{onclick}
>
	{@render children()}
</button>
