import { ArrowUpRightIcon } from "lucide-react"
import Link from "next/link"

import { RailRow } from "@/components/site/rail-row"
import { ThemeSwitcher } from "@/components/site/theme-switcher"
import profile from "@/contents/profile.json"
import { SITE_BIO, SITE_ROLE } from "@/lib/site-index"
import { entryHref, railLabel, railYear, type SiteSection } from "@/lib/site-types"

const SOCIALS = [
	{ label: "Email", href: profile.links.email },
	{ label: "LinkedIn", href: profile.links.linkedin },
	{ label: "GitHub", href: profile.links.github },
	{ label: "X", href: profile.links.x },
]

/** Rail order: writing first, education last. */
function groupSections(sections: SiteSection[]) {
	const find = (id: SiteSection["id"]) => sections.find((section) => section.id === id)
	return [
		{ label: "Writing", entries: find("writing")?.entries ?? [] },
		{ label: "Work", entries: find("work")?.entries ?? [] },
		{ label: "Projects", entries: find("projects")?.entries ?? [] },
		{ label: "Education", entries: find("edu")?.entries ?? [] },
	].filter((group) => group.entries.length > 0)
}

/**
 * Profile, bio and the index of every page at the top, links stuck to the bottom.
 * It never scrolls: if it does not fit, drop content.
 */
export function Rail({ sections }: { sections: SiteSection[] }) {
	return (
		<>
			<div className="flex flex-col gap-6">
				<header>
					<div className="flex items-center justify-between gap-2">
						<h1 className="text-2xl/8 font-semibold tracking-tight">
							<Link
								href="/"
								className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
							>
								{profile.title}
							</Link>
						</h1>
						<ThemeSwitcher className="-mr-2" />
					</div>
					<p className="text-base/6">{SITE_ROLE}</p>
				</header>

				<p className="text-sm/5 text-pretty text-foreground/80">{SITE_BIO}</p>

				{groupSections(sections).map((group) => (
					<section key={group.label} className="flex flex-col gap-1">
						<h2 className="mb-1 font-mono text-xs/5 font-medium text-muted-foreground uppercase">
							{group.label}
						</h2>
						<ul className="-mx-2.5 flex flex-col">
							{group.entries.map((entry) => (
								<li key={entry.slug}>
									<RailRow
										href={entryHref("", entry)}
										{...railLabel(entry)}
										year={railYear(entry)}
									/>
								</li>
							))}
						</ul>
					</section>
				))}
			</div>

			<ul className="flex flex-wrap gap-x-4 gap-y-1 pt-6">
				{SOCIALS.map(({ label, href }) => (
					<li key={label}>
						<a
							href={href}
							target={href.startsWith("mailto:") ? undefined : "_blank"}
							rel="noreferrer"
							data-ph-capture-attribute-social={label}
							className="inline-flex items-center gap-0.5 text-sm/5 underline decoration-foreground/30 underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							{label}
							<ArrowUpRightIcon className="size-3.5 text-muted-foreground" aria-hidden />
						</a>
					</li>
				))}
			</ul>
		</>
	)
}
