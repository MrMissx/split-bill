// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	interface RateLimitStub {
		fetch(input: string): Promise<Response>
	}
	interface RateLimitNamespace {
		idFromName(name: string): unknown
		get(id: unknown): RateLimitStub
	}

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		interface Platform {
			env: {
				SPLITBILL_OCR_SECRET?: string
				SPLITBILL_OCR_WEBHOOK?: string
				OCR_RATE_LIMIT?: RateLimitNamespace
			}
		}
	}
}

import "unplugin-icons/types/svelte"

export {}
