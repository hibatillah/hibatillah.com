import Image from "next/image"
import Link from "next/link"

import profile from "@/contents/profile.json"
import { entryHref, type SiteEntry } from "@/lib/site-types"
import { cn } from "@/lib/utils"

/** Uppercase mono micro-label (DESIGN.md: h6 / eyebrow). */
export function Eyebrow({ className, ...props }: React.ComponentProps<"h2">) {
	return (
		<h2
			className={cn(
				"font-mono text-[0.8125rem] leading-normal font-medium tracking-[0.08em] text-muted-foreground uppercase",
				className,
			)}
			{...props}
		/>
	)
}

/** Calloveya is the portfolio wordmark only (DESIGN.md). */
export function Wordmark({ href, className }: { href: string; className?: string }) {
	return (
		<Link
			href={href}
			className={cn(
				"font-calloveya text-4xl/tight font-medium text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
				className,
			)}
		>
			Hibatillah
		</Link>
	)
}

const SOCIALS = [
	{ label: "GitHub", href: profile.links.github },
	{ label: "LinkedIn", href: profile.links.linkedin },
	{ label: "X", href: profile.links.x },
	{ label: "Email", href: profile.links.email },
]

export function SocialLinks({ className }: { className?: string }) {
	return (
		<ul className={cn("flex flex-wrap gap-x-4 gap-y-1", className)}>
			{SOCIALS.map(({ label, href }) => (
				<li key={label}>
					<a
						href={href}
						target={href.startsWith("mailto:") ? undefined : "_blank"}
						rel="noreferrer"
						className="text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
					>
						{label}
					</a>
				</li>
			))}
		</ul>
	)
}

/**
 * The page's figure as a still. Line drawings use dark ink, so dark mode inverts them and rotates
 * the hue back so the accent stays blue.
 */
export function FigureThumb({
	name,
	className,
	priority,
}: {
	name: string
	className?: string
	priority?: boolean
}) {
	return (
		<div className={cn("relative aspect-video overflow-hidden", className)}>
			<Image
				src={`/figures/${name}/${name}.svg`}
				alt=""
				fill
				unoptimized
				priority={priority}
				sizes="(min-width: 1024px) 40rem, 100vw"
				className="object-contain p-3 transition-transform duration-300 ease-out group-hover/card:scale-[1.02] motion-reduce:transition-none dark:hue-rotate-180 dark:invert"
			/>
		</div>
	)
}

/** Linked card on the page surface: `card` fill, `rounded-xl`, 1px foreground/10 ring, no shadow. */
export function EntryCard({
	entry,
	base,
	priority,
	className,
}: {
	entry: SiteEntry
	base: string
	priority?: boolean
	className?: string
}) {
	return (
		<Link
			href={entryHref(base, entry)}
			className={cn(
				"group/card flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10 transition-shadow outline-none hover:ring-foreground/25 focus-visible:ring-3 focus-visible:ring-ring/50",
				className,
			)}
		>
			{entry.figure ? (
				<FigureThumb
					name={entry.figure}
					priority={priority}
					className="border-b border-foreground/10"
				/>
			) : null}
			<div className="flex flex-1 flex-col gap-1 p-4">
				<div className="flex items-baseline justify-between gap-4">
					<h3 className="text-lg/snug font-semibold">{entry.title}</h3>
					<span className="shrink-0 text-sm text-muted-foreground">{entry.meta}</span>
				</div>
				<p>{entry.subtitle}</p>
				{entry.stacks?.length ? (
					<ul className="mt-auto flex flex-wrap gap-1.5 pt-3">
						{entry.stacks.map((stack) => (
							<li
								key={stack}
								className="rounded-sm bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground"
							>
								{stack}
							</li>
						))}
					</ul>
				) : null}
			</div>
		</Link>
	)
}

/** Plain row for work, education and writing lists. */
export function EntryRow({
	entry,
	base,
	className,
}: {
	entry: SiteEntry
	base: string
	className?: string
}) {
	return (
		<Link
			href={entryHref(base, entry)}
			className={cn(
				"group/row -mx-3 flex items-baseline justify-between gap-6 rounded-lg px-3 py-2.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
				className,
			)}
		>
			<span className="flex min-w-0 flex-col">
				<span className="font-medium text-foreground">{entry.title}</span>
				<span className="text-muted-foreground">{entry.subtitle}</span>
			</span>
			<span className="shrink-0 text-muted-foreground">{entry.meta}</span>
		</Link>
	)
}
