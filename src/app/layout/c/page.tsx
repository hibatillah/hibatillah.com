import Link from "next/link"

import { EntryCard, EntryRow, Eyebrow, FigureThumb } from "@/components/site/parts"
import { getSiteIndex } from "@/lib/site-index"
import { entryHref } from "@/lib/site-types"

const BASE = "/layout/c"

export default async function Page() {
	const sections = await getSiteIndex()
	const projects = sections.find((section) => section.id === "projects")?.entries ?? []
	const [lead, ...otherProjects] = projects
	const rest = sections.filter((section) => section.id !== "projects")

	return (
		<>
			{lead ? (
				<section className="grid grid-cols-1 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 lg:grid-cols-[1fr_1.4fr]">
					<div className="flex flex-col justify-between gap-8 p-6 lg:p-8">
						<div className="flex flex-col gap-3">
							<h1 className="text-2xl/snug font-semibold">Hibatillah Hasanin</h1>
							<p className="max-w-sm">
								Full-stack developer based in Indonesia. I build with TypeScript, mostly React,
								Next.js, Hono, and Elysia, and use Laravel and Python at work.
							</p>
						</div>
						<Link
							href={entryHref(BASE, lead)}
							className="-m-2 flex flex-col gap-0.5 rounded-lg p-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<Eyebrow>Latest project</Eyebrow>
							<span className="text-lg/snug font-semibold">{lead.title}</span>
							<span className="text-sm text-muted-foreground">{lead.subtitle}</span>
						</Link>
					</div>
					{lead.figure ? (
						<Link
							href={entryHref(BASE, lead)}
							aria-hidden
							tabIndex={-1}
							className="group/card bg-muted/40 max-lg:order-first"
						>
							<FigureThumb name={lead.figure} priority className="h-full min-h-64" />
						</Link>
					) : null}
				</section>
			) : null}

			<section id="projects" className="flex scroll-mt-8 flex-col gap-3 pt-10">
				<Eyebrow>Projects</Eyebrow>
				<div className="grid gap-4 sm:grid-cols-2">
					{otherProjects.map((entry) => (
						<EntryCard key={entry.slug} entry={entry} base={BASE} />
					))}
				</div>
			</section>

			<div className="grid gap-x-16 gap-y-10 pt-10 lg:grid-cols-2">
				{rest.map((section) => (
					<section key={section.id} id={section.id} className="flex scroll-mt-8 flex-col gap-1">
						<Eyebrow className="pb-2">{section.label}</Eyebrow>
						{section.entries.map((entry) => (
							<EntryRow key={entry.slug} entry={entry} base={BASE} />
						))}
					</section>
				))}
			</div>
		</>
	)
}
