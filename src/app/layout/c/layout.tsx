import type { Metadata } from "next"
import Link from "next/link"

import { Wordmark } from "@/components/site/parts"
import { Button } from "@/components/ui/button"
import profile from "@/contents/profile.json"
import { getSiteIndex } from "@/lib/site-index"

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Experiment C: top bar, wide content. The home page leads with a figure. */
export default async function Layout({ children }: { children: React.ReactNode }) {
	const sections = await getSiteIndex()

	return (
		<div className="mx-auto flex min-h-svh max-w-6xl flex-col px-4">
			<header className="flex items-center justify-between gap-4 py-4">
				<Wordmark href="/layout/c" className="text-3xl/tight" />
				<nav aria-label="Sections" className="flex items-center gap-1">
					<ul className="flex items-center gap-1 max-md:hidden">
						{sections.map((section) => (
							<li key={section.id}>
								<Button
									variant="ghost"
									nativeButton={false}
									render={<Link href={`/layout/c#${section.id}`} />}
								>
									{section.label}
								</Button>
							</li>
						))}
					</ul>
					<Button nativeButton={false} render={<a href={profile.links.email} />}>
						Email
					</Button>
				</nav>
			</header>
			<main className="flex min-w-0 flex-1 flex-col gap-6 pt-6 pb-16">{children}</main>
		</div>
	)
}
