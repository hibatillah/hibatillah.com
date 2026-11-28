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
