"use client"

import Link from "next/link"

import { useShell } from "@/components/site/shell"

export type PrintPlace = {
	/** Desktop position (percent of the panel) and tilt (degrees). */
	x: number
	y: number
	r: number
	/** Phone position and tilt. Looser than desktop on purpose. */
	mx: number
	my: number
	mr: number
}

/** A figure on white paper with a handwritten caption. Static: it only lifts on hover. */
export function Print({
	slug,
	href,
	caption,
	date,
	lead,
	place,
	children,
}: {
	slug: string
	href: string
	caption: string
	date: string
	lead?: boolean
	place: PrintPlace
	children: React.ReactNode
}) {
	const { highlighted, setHighlighted } = useShell()

	return (
		<Link
			href={href}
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
					"--r": place.r,
					"--mx": place.mx,
					"--my": place.my,
					"--mr": place.mr,
				} as React.CSSProperties
			}
		>
			<div className="a2-pic fig">{children}</div>
			<div className="a2-caption">
				{caption}
				<span>{date}</span>
			</div>
		</Link>
	)
}
