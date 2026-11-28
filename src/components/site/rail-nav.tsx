"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { entryHref, type SiteSection } from "@/lib/site-types"
import { cn } from "@/lib/utils"

import { Eyebrow } from "./parts"

/** Index of every page for the left rail. The open page gets a `primary` dot (the active state). */
export function RailNav({ sections, base }: { sections: SiteSection[]; base: string }) {
	const pathname = usePathname()

	return (
		<nav aria-label="Pages" className="flex flex-col gap-6">
			{sections.map((section) => (
				<div key={section.id} className="flex flex-col gap-1">
					<Eyebrow className="px-3 pb-1">{section.label}</Eyebrow>
					<ul className="flex flex-col">
						{section.entries.map((entry) => {
							const href = entryHref(base, entry)
							const active = pathname === href
							return (
								<li key={href}>
									<Link
										href={href}
										aria-current={active ? "page" : undefined}
										className={cn(
											"flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
											active
												? "bg-muted text-foreground"
												: "text-muted-foreground hover:text-foreground",
										)}
									>
										<span
											aria-hidden
											className={cn(
												"size-1.5 shrink-0 rounded-full",
												active ? "bg-primary" : "bg-transparent",
											)}
										/>
										<span className="min-w-0 flex-1 truncate">{entry.title}</span>
									</Link>
								</li>
							)
						})}
					</ul>
				</div>
			))}
		</nav>
	)
}
