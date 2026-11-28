import type { Metadata } from "next"
import Link from "next/link"

import { SocialLinks, Wordmark } from "@/components/site/parts"
import { getSiteIndex, SITE_ROLE } from "@/lib/site-index"

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Experiment B: fixed rail on the page surface, a feed of figure cards on the right. */
export default async function Layout({ children }: { children: React.ReactNode }) {
	const sections = await getSiteIndex()

	return (
		<div className="mx-auto grid min-h-svh max-w-6xl gap-x-16 px-4 lg:grid-cols-[14rem_1fr]">
			<aside className="flex flex-col gap-8 pt-8 lg:sticky lg:top-0 lg:h-svh lg:py-12">
				<header className="flex flex-col gap-1">
					<Wordmark href="/layout/b" />
					<p>{SITE_ROLE}</p>
				</header>
				<nav aria-label="Sections" className="max-lg:hidden">
					<ul className="flex flex-col gap-1">
						{sections.map((section) => (
							<li key={section.id}>
								<Link
									href={`/layout/b#${section.id}`}
									className="text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
								>
									{section.label}
								</Link>
							</li>
						))}
					</ul>
				</nav>
				<SocialLinks className="flex-col gap-y-1 max-lg:flex-row lg:mt-auto" />
			</aside>
			<main className="flex min-w-0 flex-col gap-6 py-8 lg:py-12">{children}</main>
		</div>
	)
}
