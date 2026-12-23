"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

/** One line in the rail: title and muted role on the left, year on the right. */
export function RailRow({
	href,
	name,
	role,
	year,
}: {
	href: string
	name: string
	role: string
	year: string
}) {
	const pathname = usePathname()
	const active = pathname === href

	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			data-ph-capture-attribute-rail-link={href}
			className={cn(
				"flex items-baseline gap-4 rounded-[10px] px-2.5 py-[3px] text-sm/5 outline-none hover:bg-foreground/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50",
				active && "bg-foreground/[0.04]",
			)}
		>
			<span className="min-w-0 flex-1 truncate">
				<span>{name}</span>
				{role ? <span className="text-muted-foreground"> · {role}</span> : null}
			</span>
			<span className="shrink-0 font-mono text-xs text-muted-foreground uppercase">{year}</span>
		</Link>
	)
}
