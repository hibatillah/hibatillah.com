import { EntryCard, EntryRow, Eyebrow } from "@/components/site/parts"
import { getSiteIndex } from "@/lib/site-index"

const BASE = "/layout/b"

export default async function Page() {
	const sections = await getSiteIndex()

	return (
		<>
			<h1 className="text-base font-medium">Hibatillah Hasanin</h1>
			<section className="flex max-w-xl flex-col gap-3">
				<p>
					Full-stack developer based in Indonesia. I build with TypeScript, mostly React, Next.js,
					Hono, and Elysia, and use Laravel and Python at work.
				</p>
				<p>
					Right now I'm exploring Rust for better performance, on the backend and in desktop apps.
				</p>
			</section>

			{sections.map((section) => (
				<section key={section.id} id={section.id} className="flex scroll-mt-8 flex-col gap-3 pt-8">
					<Eyebrow>{section.label}</Eyebrow>
					{section.id === "projects" ? (
						<div className="grid gap-4 sm:grid-cols-2">
							{section.entries.map((entry, index) => (
								<EntryCard
									key={entry.slug}
									entry={entry}
									base={BASE}
									priority={index === 0}
									className={index === 0 ? "sm:col-span-2" : undefined}
								/>
							))}
						</div>
					) : (
						<div className="flex flex-col">
							{section.entries.map((entry) => (
								<EntryRow key={entry.slug} entry={entry} base={BASE} />
							))}
						</div>
					)}
				</section>
			))}
		</>
	)
}
