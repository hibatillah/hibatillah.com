import { SocialLinks, Wordmark } from "@/components/site/parts"
import { RailNav } from "@/components/site/rail-nav"
import { getSiteIndex, SITE_ROLE } from "@/lib/site-index"

/** Left rail with the index, right panel with the page (`children`). Stacks on small screens. */
export default async function Layout({ children }: { children: React.ReactNode }) {
	const sections = await getSiteIndex()

	return (
		<div className="mx-auto grid min-h-svh max-w-[100rem] gap-4 p-4 lg:grid-cols-[22rem_1fr]">
			<aside className="flex flex-col gap-8 px-2 pt-4 lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] lg:overflow-y-auto lg:pt-6 lg:pb-2">
				<header className="flex flex-col gap-1 px-3">
					<Wordmark href="/" />
					<p>{SITE_ROLE}</p>
				</header>
				<details className="group/index px-3 lg:hidden">
					<summary className="cursor-pointer rounded-lg py-1 text-sm font-medium text-foreground outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50">
						Index
					</summary>
					<div className="-mx-3 pt-4">
						<RailNav sections={sections} base="" />
					</div>
				</details>
				<div className="max-lg:hidden">
					<RailNav sections={sections} base="" />
				</div>
				<SocialLinks className="px-3 lg:mt-auto" />
			</aside>
			<main className="min-w-0 rounded-xl bg-card ring-1 ring-foreground/10">
				<div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-8 lg:px-12 lg:py-16">
					{children}
				</div>
			</main>
		</div>
	)
}
