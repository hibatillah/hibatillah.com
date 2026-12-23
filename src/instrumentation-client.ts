import posthog from "posthog-js"

import { appHost } from "@/lib/posthog-hosts"

const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY

// Live site only, so dev and preview visits stay out of the numbers; a build without the key sends nothing.
if (apiKey && process.env.NEXT_PUBLIC_VERCEL_ENV === "production") {
	posthog.init(apiKey, {
		api_host: "/ingest",
		ui_host: appHost,
		defaults: "2026-08-30",
		// Web analytics: a pageview on every route change, and the time spent on each page.
		capture_pageview: "history_change",
		capture_pageleave: true,
		// Product analytics: clicks on links and buttons without extra code; links add data-ph-capture-attribute-* properties.
		autocapture: true,
		capture_heatmaps: true,
		// Errors and Core Web Vitals, in place of Speed Insights.
		capture_exceptions: true,
		capture_performance: true,
		// Nothing is stored on the device, so no consent banner; a return visit on another day counts as new.
		cookieless_mode: "always",
		person_profiles: "never",
		disable_session_recording: true,
	})
}
