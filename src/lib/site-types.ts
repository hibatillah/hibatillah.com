import type { ContentCategory } from "@/lib/types"

/** Client-safe: no server imports here, so client components can use these. */

/** URL segment of a detail route, e.g. `/project/foldline`. */
export type RouteType = "work" | "project" | "writing" | "edu"

export type SectionId = "work" | "projects" | "writing" | "edu"

export interface SiteEntry {
	slug: string
	routeType: RouteType
	title: string
	/** Company, college or one-line headline. */
	subtitle: string
	/** Period or date. */
	meta: string
	stacks?: string[]
	/** Folder name under `public/figures/` when the page has a figure. */
	figure?: string
}

export interface SiteSection {
	id: SectionId
	label: string
	entries: SiteEntry[]
}

export const ROUTE_CATEGORY: Record<RouteType, ContentCategory> = {
	work: "work",
	project: "projects",
	writing: "writings",
	edu: "edu",
}

export function entryHref(base: string, entry: Pick<SiteEntry, "routeType" | "slug">) {
	return `${base}/${entry.routeType}/${entry.slug}`
}

/** Name and muted role for one rail row. Work leads with the company, education with the college. */
export function railLabel(entry: SiteEntry) {
	switch (entry.routeType) {
		case "work":
			return { name: entry.subtitle, role: entry.title }
		case "edu":
			return { name: entry.subtitle, role: entry.title }
		case "project":
			return { name: entry.title, role: "" }
		case "writing":
			return { name: entry.title, role: "" }
	}
}

/** Year column of a rail row: "Feb 2026 - now" becomes "2026 – now", "Feb - Jul 2024" becomes "2024". Writing keeps its date. */
export function railYear(entry: SiteEntry) {
	const years = [...new Set(entry.meta.match(/\d{4}/g) ?? [])]
	if (entry.routeType === "writing") return years[0] ?? entry.meta
	if (/\bnow\b/i.test(entry.meta)) return entry.routeType === "work" ? "current" : years[0]
	return years.length > 1 ? `${years[0]} – ${years[years.length - 1]}` : (years[0] ?? entry.meta)
}

/** Date written on a print: the last "Mon YYYY" in the period as "Mon YY", else the bare year. */
export function printDate(meta: string) {
	const dates = [...meta.matchAll(/([A-Z][a-z]{2}) (\d{4})/g)]
	const last = dates[dates.length - 1]
	return last ? `${last[1]} ${last[2].slice(2)}` : (meta.match(/\d{4}/)?.[0] ?? meta)
}
