"use client"

import Link from "next/link"

import { useShell } from "@/components/site/shell"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export type PrintPlace = {
	/** Desktop position, percent of the panel. */
	x: number
	y: number
	/** Phone position. Looser than desktop on purpose. */
	mx: number
	my: number
}

/** A bare figure on the board. Hover shows a tooltip with the name and year, and the figure grows a little. */
export function Print({
	slug,
	href,
	caption,
	year,
	lead,
	place,
	children,
}: {
	slug: string
	href: string
	caption: string
	year: string
	lead?: boolean
	place: PrintPlace
	children: React.ReactNode
}) {
	const { highlighted, setHighlighted } = useShell()

	return (
		<Tooltip>
			<TooltipTrigger
				render={<Link href={href} />}
				aria-label={`${caption}, ${year}`}
				data-lead={lead ? "" : undefined}
				data-hl={highlighted === slug ? "" : undefined}
				onPointerEnter={() => setHighlighted(slug)}
				onPointerLeave={() => setHighlighted(null)}
				onFocus={() => setHighlighted(slug)}
				onBlur={() => setHighlighted(null)}
				className="a2-print"
				style={
					{
						"--x": place.x,
						"--y": place.y,
						"--mx": place.mx,
						"--my": place.my,
					} as React.CSSProperties
				}
			>
				<div className="a2-pic fig">{children}</div>
			</TooltipTrigger>
			<TooltipContent side="top" sideOffset={8}>
				{caption} · {year}
			</TooltipContent>
		</Tooltip>
	)
}
