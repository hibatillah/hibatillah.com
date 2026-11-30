"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { useShell } from "@/components/site/shell"
import { cn } from "@/lib/utils"

/** One line in the rail: title and muted role on the left, year on the right. */
export function RailRow({
	slug,
	href,
	name,
	role,
	year,
}: {
	slug: string
	href: string
	name: string
	role: string
	year: string
}) {
	const pathname = usePathname()
	const { highlighted, setHighlighted } = useShell()
	const active = pathname === href

	return (
		<Link
			href={href}
			aria-current={active ? "page" : undefined}
			onPointerEnter={() => setHighlighted(slug)}
			onPointerLeave={() => setHighlighted(null)}
			onFocus={() => setHighlighted(slug)}
			onBlur={() => setHighlighted(null)}
			className={cn(
				"flex items-baseline gap-4 rounded-[10px] px-2.5 py-[3px] text-sm/5 outline-none hover:bg-foreground/[0.04] focus-visible:ring-3 focus-visible:ring-ring/50",
				(active || highlighted === slug) && "bg-foreground/[0.04]",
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
