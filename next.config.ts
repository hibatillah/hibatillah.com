import { readdirSync } from "node:fs"

import createMDX from "@next/mdx"
import type { NextConfig } from "next"

import profile from "./src/contents/profile.json"
import { assetsHost, ingestHost } from "./src/lib/posthog-hosts"

/** Slugs per content folder, read once at build time for `src/lib/known-slugs.ts`. */
const contentSlugs = Object.fromEntries(
	["edu", "work", "projects", "writings"].map((category) => [
		category,
		readdirSync(`src/contents/${category}`)
			.filter((file) => file.endsWith(".mdx"))
			.map((file) => file.replace(/\.mdx$/, "")),
	]),
)

const nextConfig: NextConfig = {
	env: { CONTENT_SLUGS: JSON.stringify(contentSlugs) },
	pageExtensions: ["js", "jsx", "ts", "tsx", "md", "mdx"],
	reactCompiler: true,
	cacheComponents: true,
	partialPrefetching: true,
	experimental: {
		turbopackRustReactCompiler: true,
		agentUpgrade: "security",
	},
	redirects: () => {
		const renamedProjects = [
			{ source: "/project/notch", destination: "/project/foldline", permanent: true },
			{ source: "/project/notch.md", destination: "/project/foldline.md", permanent: true },
		]
		const socialLinks = Object.entries(profile.links)
			.filter(([, url]) => !url.startsWith("mailto:"))
			.map(([label, url]) => ({
				source: `/links/${label}`,
				destination: url,
				permanent: true,
			}))
		return [...renamedProjects, ...socialLinks]
	},
	rewrites: async () => [
		{ source: "/project/:slug.md", destination: "/raw/project/:slug" },
		{ source: "/work/:slug.md", destination: "/raw/work/:slug" },
		{ source: "/edu/:slug.md", destination: "/raw/edu/:slug" },
		{ source: "/writing/:slug.md", destination: "/raw/writing/:slug" },
		// PostHog goes through this site so blockers that match posthog.com do not drop it; static and array before the catch-all.
		{ source: "/ingest/static/:path*", destination: `${assetsHost}/static/:path*` },
		{ source: "/ingest/array/:path*", destination: `${assetsHost}/array/:path*` },
		{ source: "/ingest/:path*", destination: `${ingestHost}/:path*` },
	],
	// PostHog's endpoints end in a slash; do not redirect them.
	skipTrailingSlashRedirect: true,
	// RFC 8288 Link headers advertising machine-readable representations to agents.
	headers: async () => [
		// Baseline security headers applied to every route.
		{
			source: "/(.*)",
			headers: [
				{
					key: "Strict-Transport-Security",
					value: "max-age=63072000; includeSubDomains; preload",
				},
				{ key: "X-Content-Type-Options", value: "nosniff" },
				{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
				{ key: "X-Frame-Options", value: "DENY" },
				{
					key: "Permissions-Policy",
					value: "camera=(), microphone=(), geolocation=()",
				},
			],
		},
		{
			source: "/",
			headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/markdown"' }],
		},
		{
			source: "/project/:slug",
			headers: [
				{ key: "Link", value: '</project/:slug.md>; rel="alternate"; type="text/markdown"' },
			],
		},
		{
			source: "/work/:slug",
			headers: [{ key: "Link", value: '</work/:slug.md>; rel="alternate"; type="text/markdown"' }],
		},
		{
			source: "/edu/:slug",
			headers: [{ key: "Link", value: '</edu/:slug.md>; rel="alternate"; type="text/markdown"' }],
		},
		{
			source: "/writing/:slug",
			headers: [
				{ key: "Link", value: '</writing/:slug.md>; rel="alternate"; type="text/markdown"' },
			],
		},
	],
}

const withMDX = createMDX({
	options: {
		remarkPlugins: ["remark-frontmatter", "remark-mdx-frontmatter", "remark-gfm"],
		rehypePlugins: [],
	},
})

export default withMDX(nextConfig)
