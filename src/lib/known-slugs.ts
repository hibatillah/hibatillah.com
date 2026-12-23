import type { ContentCategory } from "@/lib/types"

/** Slugs of every MDX file, written into the build by next.config.ts, so nothing reads the disk per request. */
const KNOWN_SLUGS = JSON.parse(process.env.CONTENT_SLUGS ?? "{}") as Partial<
	Record<ContentCategory, string[]>
>

export function isKnownSlug(category: ContentCategory, slug: string) {
	return KNOWN_SLUGS[category]?.includes(slug) ?? false
}

/** URL segment to content directory. */
export const TYPE_TO_CATEGORY: Record<string, ContentCategory> = {
	project: "projects",
	work: "work",
	edu: "edu",
	writing: "writings",
}
