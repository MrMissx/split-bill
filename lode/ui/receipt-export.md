# Receipt Export

`SaveToClipboard` finds `#receipt` in the DOM, renders it with `dom-to-image` `toBlob`, awaits the clipboard write, animates the receipt (Web Animations API squash + flash, does not touch CSS animations), switches the button to "Copied" for 1.6s, and shows a toast via `toast.show()` from `lib/toast.svelte.ts`. Failures show "Failed to copy receipt".

```ts
const node = document.getElementById("receipt")
const blob = await domtoimage.toBlob(node)
await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
node.animate(
	[
		{ transform: "scale(1)" },
		{ transform: "scale(0.97)", filter: "brightness(1.4)" },
		{ transform: "scale(1)" }
	],
	420
)
```

## Invariants

- Export targets the element with id `receipt`. Renaming that id breaks export.
- Export captures whatever is rendered, so the receipt must stay in the DOM.

```mermaid
sequenceDiagram
  participant U as User
  participant SC as SaveToClipboard
  participant D as DOM
  participant DI as dom-to-image
  participant C as Clipboard
  U->>SC: click Copy Bill
  SC->>D: getElementById("receipt")
  SC->>DI: toBlob(node)
  DI-->>SC: PNG blob
  SC->>C: write image/png
  SC-->>U: toast
```

Related: [summary.md](summary.md), [../plans/roadmap.md](../plans/roadmap.md).
