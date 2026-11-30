"use client"

import { ChevronLeftIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { createContext, useContext, useEffect, useRef, useState } from "react"

import { ThemeSwitcher } from "@/components/site/theme-switcher"
import { cn } from "@/lib/utils"

import "@/components/site/site.css"

type Pane = "portfolio" | "figures"

type ShellState = {
	/** Phone only: which pane the home page shows. */
	pane: Pane
	setPane: (pane: Pane) => void
	/** Slug of the rail row or print under the pointer, so each side can light up its twin. */
	highlighted: string | null
	setHighlighted: (slug: string | null) => void
}

const ShellContext = createContext<ShellState | null>(null)

export function useShell() {
	const state = useContext(ShellContext)
	if (!state) throw new Error("useShell must be used inside <Shell>")
	return state
}

/**
 * Fixed rail on the left, one rounded panel on the right (desktop, from 64rem).
 * On phones the home page switches between the rail and the panel with a pill, and detail pages
 * show only the panel.
 */
export function Shell({ rail, children }: { rail: React.ReactNode; children: React.ReactNode }) {
	const pathname = usePathname()
	const isHome = pathname === "/"
	const [pane, setPane] = useState<Pane>("portfolio")
	const [highlighted, setHighlighted] = useState<string | null>(null)
	const panelRef = useRef<HTMLElement>(null)

	// The panel scrolls by itself, so Next's window scroll does not reset it.
	useEffect(() => {
		panelRef.current?.scrollTo(0, 0)
	}, [pathname])

	return (
		<ShellContext value={{ pane, setPane, highlighted, setHighlighted }}>
			<div className="a2-shell">
				<aside className={cn("a2-rail", !(isHome && pane === "portfolio") && "max-lg:hidden")}>
					{rail}
				</aside>
				<main
					ref={panelRef}
					className={cn(
						"a2-panel",
						isHome ? "a2-home" : "a2-detail",
						isHome && pane !== "figures" && "max-lg:hidden",
					)}
				>
					{isHome ? null : <MobileBar />}
					{children}
				</main>
				<PanePill isHome={isHome} />
			</div>
		</ShellContext>
	)
}

/** Phone only: back button and theme toggle above a detail page. */
function MobileBar() {
	const router = useRouter()

	return (
		<div className="flex items-center justify-between px-6 pt-6 lg:hidden">
			<button
				type="button"
				onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
				className="inline-flex h-8 items-center gap-1 rounded-full border border-foreground/25 bg-background pr-3 pl-2 text-[13px] leading-none font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<ChevronLeftIcon className="size-3.5" aria-hidden />
				Back
			</button>
			<ThemeSwitcher className="-mr-2" />
		</div>
	)
}

const PANES: { id: Pane; label: string }[] = [
	{ id: "portfolio", label: "Portfolio" },
	{ id: "figures", label: "Figures" },
]

/** Phone only: pill fixed at the bottom center. Buttons on the home page, links back to it elsewhere. */
function PanePill({ isHome }: { isHome: boolean }) {
	const { pane, setPane } = useShell()
	const itemClass = (active: boolean) =>
		cn(
			"relative w-28 rounded-full py-2 text-center text-sm/5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
			active ? "bg-foreground text-background" : "text-muted-foreground",
		)

	return (
		<div
			role="group"
			aria-label="View"
			className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 rounded-full border border-foreground/10 bg-background/85 p-1 shadow-lg shadow-black/5 backdrop-blur lg:hidden"
		>
			{PANES.map(({ id, label }) =>
				isHome ? (
					<button
						key={id}
						type="button"
						aria-pressed={pane === id}
						className={itemClass(pane === id)}
						onClick={() => setPane(id)}
					>
						{label}
					</button>
				) : (
					<Link
						key={id}
						href="/"
						className={itemClass(id === "figures")}
						onClick={() => setPane(id)}
					>
						{label}
					</Link>
				),
			)}
		</div>
	)
}
