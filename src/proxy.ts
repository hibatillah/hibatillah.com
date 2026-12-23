import { type NextRequest, NextResponse } from "next/server"

import { isKnownSlug, TYPE_TO_CATEGORY } from "@/lib/known-slugs"

/**
 * 404s for unknown detail pages, and markdown content negotiation for agents (RFC 7231 §5.3.2).
 *
 * With Cache Components a page streams its shell first, so `notFound()` inside it still answers 200.
 * The slug is checked here instead, before the response starts.
 *
 * When a request carries `Accept: text/markdown`, serve the markdown representation that already
 * exists for the route — without changing the URL:
 *
 * - `/` → `/llms.txt` (the site map for LLMs)
 * - `/project|work|edu|writing/<slug>` → `/raw/<type>/<slug>` (the raw MDX endpoint)
 *
 * Browsers (which send `Accept: text/html`) fall through untouched, so the HTML response stays the
 * default. `[^/.]+` keeps `<slug>.md` paths (handled by the rewrites in next.config.ts) out of this
 * matcher.
 */
const NEGOTIABLE = /^\/(project|work|edu|writing)\/([^/.]+)$/

/** Any address under a detail route, except the `.md` endpoints, which answer their own 404. */
const DETAIL = /^\/(project|work|edu|writing)\/((?!.*\.md\/?$)[^/]+)\/?$/

/** In dev the slug list is only as new as the last server start, so there the page itself decides. */
function isUnknownDetail(pathname: string) {
	const detail = pathname.match(DETAIL)
	if (!detail || process.env.NODE_ENV === "development") return false
	return !isKnownSlug(TYPE_TO_CATEGORY[detail[1]], detail[2])
}

export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl

	if (isUnknownDetail(pathname)) {
		// No route has this path, so Next answers with not-found.tsx and a 404 while the URL stays.
		return NextResponse.rewrite(new URL("/not-found", request.url))
	}

	// skipTrailingSlashRedirect (for PostHog) turns off Next's own redirect.
	if (pathname !== "/" && pathname.endsWith("/")) {
		const url = new URL(request.url)
		url.pathname = pathname.replace(/\/+$/, "")
		return NextResponse.redirect(url, 308)
	}

	const accept = request.headers.get("accept") ?? ""
	if (!accept.includes("text/markdown")) return NextResponse.next()

	if (pathname === "/") {
		const url = request.nextUrl.clone()
		url.pathname = "/llms.txt"
		return NextResponse.rewrite(url)
	}

	const match = pathname.match(NEGOTIABLE)

	if (match) {
		const url = request.nextUrl.clone()
		url.pathname = `/raw/${match[1]}/${match[2]}`
		return NextResponse.rewrite(url)
	}

	return NextResponse.next()
}

export const config = {
	matcher: ["/", "/project/:slug", "/work/:slug", "/edu/:slug", "/writing/:slug"],
}
