import posthog from "posthog-js"

/** Events the site sends on purpose; autocapture covers every other click. */
type SiteEvents = {
	sticker_peeled: { sticker: string; input: "mouse" | "touch" | "keyboard" }
	stickers_reset: Record<string, never>
	theme_changed: { theme: "light" | "dark" }
}

/** Sends one named event; does nothing while analytics is off (no key, or not the live site). */
export function trackEvent<Name extends keyof SiteEvents>(
	name: Name,
	properties?: SiteEvents[Name],
) {
	if (typeof window === "undefined" || !posthog.__loaded) return
	posthog.capture(name, properties)
}
