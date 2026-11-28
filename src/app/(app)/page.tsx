import { EntryCard, EntryRow, Eyebrow } from "@/components/site/parts"
import { getSiteIndex } from "@/lib/site-index"

export default async function Page() {
	const sections = await getSiteIndex()
	const writing = sections.find((section) => section.id === "writing")
	const lead = sections.find((section) => section.id === "projects")?.entries[0]

	return (
		<>
			<h1 className="text-base font-medium">Hibatillah Hasanin</h1>

			<section className="flex flex-col gap-3">
				<p>
					Full-stack developer based in Indonesia. I build with TypeScript, mostly React, Next.js,
					Hono, and Elysia, and use Laravel and Python at work.
				</p>
				<p>
					Right now I'm exploring Rust for better performance, on the backend and in desktop apps.
				</p>
			</section>

			{lead ? (
				<section className="flex flex-col gap-3">
					<Eyebrow>Latest project</Eyebrow>
					<EntryCard entry={lead} base="" priority className="bg-muted/50 ring-0" />
				</section>
			) : null}

			{writing ? (
				<section className="flex flex-col gap-1">
					<Eyebrow>Latest writing</Eyebrow>
					{writing.entries.map((entry) => (
						<EntryRow key={entry.slug} entry={entry} base="" />
					))}
				</section>
			) : null}
		</>
	)
}
