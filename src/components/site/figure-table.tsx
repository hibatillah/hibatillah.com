import { FigureSvg } from "@/components/site/figure"
import { Print, type PrintPlace } from "@/components/site/print"
import { entryHref, printDate, type SiteSection } from "@/lib/site-types"

type PrintSpec = { slug: string; caption: string; lead?: boolean; place: PrintPlace }

/** Foldline leads. Positions are percent of the panel, tilts in degrees (desktop, then phone). */
const PRINTS: PrintSpec[] = [
	{
		slug: "foldline",
		caption: "Foldline",
		lead: true,
		place: { x: 6, y: 29, r: -2, mx: 18, my: 3.6, mr: -5 },
	},
	{
		slug: "encure",
		caption: "Encure",
		place: { x: 42, y: 15, r: 2, mx: 3, my: 38.5, mr: 6 },
	},
	{
		slug: "audit-report-management-system",
		caption: "Audit Report System",
		place: { x: 71, y: 15, r: -1.5, mx: 50, my: 31.4, mr: -4 },
	},
	{
		slug: "ai-programmer-onesia",
		caption: "Onesia",
		place: { x: 42, y: 52, r: -2, mx: 7.7, my: 64.7, mr: -7 },
	},
	{
		slug: "working-with-coding-agents",
		caption: "Work with agent",
		place: { x: 71, y: 52, r: 1.5, mx: 51, my: 60, mr: 5 },
	},
]

/** Home panel: five figure prints on a dotted board. Each one links to its page. */
export function FigureTable({ sections }: { sections: SiteSection[] }) {
	const entries = sections.flatMap((section) => section.entries)

	return (
		<div className="a2-stage">
			<p className="a2-note" aria-hidden>
				my newest project
				<svg
					viewBox="0 0 80 40"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.4"
					strokeLinecap="round"
				>
					<path d="M4 4c24 2 46 8 66 28" />
					<path d="M62 33l9 0M71 33l-3-9" />
				</svg>
			</p>

			{PRINTS.map(({ slug, caption, lead, place }) => {
				const entry = entries.find((item) => item.slug === slug)
				if (!entry?.figure) return null

				return (
					<Print
						key={slug}
						slug={slug}
						href={entryHref("", entry)}
						caption={caption}
						date={printDate(entry.meta)}
						lead={lead}
						place={place}
					>
						<FigureSvg name={entry.figure} />
					</Print>
				)
			})}

			<p className="a2-cue">Click a figure to open its page</p>
		</div>
	)
}
