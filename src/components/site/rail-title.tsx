"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import profile from "@/contents/profile.json"

/** The name is the page heading on the home page only. Other pages have their own `h1`. */
export function RailTitle() {
	const Heading = usePathname() === "/" ? "h1" : "p"

	return (
		<Heading className="text-2xl/8 font-semibold tracking-tight">
			<Link href="/" className="outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
				{profile.title}
			</Link>
		</Heading>
	)
}
