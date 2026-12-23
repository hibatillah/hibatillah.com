import type { MDXComponents } from "mdx/types"

// Loads the MDX figures with the page: reached only through the dynamic MDX import, they fail `instant` validation in dev.
import "@/mdx-components"
import { LayeredFigure } from "@/components/layered-figure"
import { figureFor } from "@/lib/site-index"

export type DetailMeta = { label: string; value: React.ReactNode }

/** The interactive figure is shown above the text, so the copy inside the MDX body is dropped. */
const WITHOUT_FIGURE: MDXComponents = { LayeredFigure: () => null }

/**
 * Article page: title, subtitle, figure box, metadata, description, stack chips, then the MDX body.
 * Every field comes from the page's frontmatter.
 */
export function Detail({
	slug,
	title,
	subtitle,
	meta,
	description,
	stacks,
	Content,
}: {
	slug: string
	title: string
	subtitle: string
	meta: DetailMeta[]
	description: string
	stacks?: string[]
	Content: React.ComponentType
}) {
	const figure = figureFor(slug)
	const Body = Content as React.ComponentType<{ components?: MDXComponents }>

	return (
		<div className="a2-in">
			<h1 className="text-2xl/[1.3] font-semibold tracking-tight">{title}</h1>
			<p className="text-sm/6 text-muted-foreground">{subtitle}</p>

			{figure ? (
				<div className="a2-figbox fig">
					<LayeredFigure name={figure} />
				</div>
			) : null}

			<dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-1 text-[13px]">
				{meta.map(({ label, value }) => (
					<div key={label} className="contents">
						<dt className="text-muted-foreground">{label}</dt>
						<dd>{value}</dd>
					</div>
				))}
			</dl>

			<p className="a2-description">{description}</p>

			{stacks?.length ? (
				<div className="flex flex-col gap-2">
					<h2 className="font-mono text-[13px]/6 font-medium tracking-[0.08em] text-muted-foreground uppercase">
						Stack
					</h2>
					<ul className="flex flex-wrap gap-1.5">
						{stacks.map((stack) => (
							<li
								key={stack}
								className="rounded-full border border-foreground/25 px-2.5 py-0.5 text-xs/5 text-muted-foreground"
							>
								{stack}
							</li>
						))}
					</ul>
				</div>
			) : null}

			<div>
				<Body components={WITHOUT_FIGURE} />
			</div>
		</div>
	)
}
