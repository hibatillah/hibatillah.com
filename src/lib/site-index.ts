import {
	AI_PROGRAMMER_SLUG,
	isAiProgrammerBetaVisible,
	isEduSectionVisible,
	isProjectVisible,
	isWorkSectionVisible,
} from "@/flags"
import { getContentByCategory } from "@/lib/contents"
import type { SiteSection } from "@/lib/site-types"
import type { Education, Experience, Project, Writing } from "@/lib/types"

export const SITE_ROLE = "AI Programmer at Onesia.id"

export const SITE_BIO =
	"Full-stack developer based in Indonesia. I build with TypeScript, mostly React, Next.js, Hono, and Elysia, and use Laravel and Python at work."

/** Figure folder for each page that has one in `public/figures/`. */
export const FIGURES: Record<string, string> = {
	foldline: "foldline",
	encure: "encure",
	"audit-report-management-system": "audit",
	"ai-programmer-onesia": "onesia",
	"working-with-coding-agents": "agents",
}

const WORK_ORDER = ["ai-programmer-onesia", "frontend-ministry-finance"]
const PROJECT_ORDER = [
	"foldline",
	"encure",
	"audit-report-management-system",
	"furaya-hotel-management",
	"klc-room",
	"massbeat",
]

function byOrder<T extends { slug: string }>(order: string[]) {
	const rank = (slug: string) => {
		const index = order.indexOf(slug)
		return index === -1 ? order.length : index
	}
	return (a: T, b: T) => rank(a.slug) - rank(b.slug)
}

/** Every visible page grouped for the index. Applies the same flags as the detail pages. */
export async function getSiteIndex(): Promise<SiteSection[]> {
	const [work, projects, writings, edu, showWork, showEdu, showAiProgrammer] = await Promise.all([
		getContentByCategory<Experience>("work"),
		getContentByCategory<Project>("projects"),
		getContentByCategory<Writing>("writings"),
		getContentByCategory<Education>("edu"),
		isWorkSectionVisible(),
		isEduSectionVisible(),
		isAiProgrammerBetaVisible(),
	])

	const visibleProjects = (
		await Promise.all(
			projects.map(async (item) => ((await isProjectVisible(item.slug)) ? item : null)),
		)
	).filter((item): item is Project => item !== null)

	const sections: SiteSection[] = [
		{
			id: "work",
			label: "Work",
			entries: showWork
				? work
						.filter((item) => showAiProgrammer || item.slug !== AI_PROGRAMMER_SLUG)
						.sort(byOrder(WORK_ORDER))
						.map((item) => ({
							slug: item.slug,
							routeType: "work",
							title: item.title,
							subtitle: item.company,
							meta: item.period,
							figure: FIGURES[item.slug],
						}))
				: [],
		},
		{
			id: "projects",
			label: "Projects",
			entries: visibleProjects.sort(byOrder(PROJECT_ORDER)).map((item) => ({
				slug: item.slug,
				routeType: "project",
				title: item.title,
				subtitle: item.headline,
				meta: item.period,
				stacks: item.stacks,
				figure: FIGURES[item.slug],
			})),
		},
		{
			id: "writing",
			label: "Writing",
			entries: writings.map((item) => ({
				slug: item.slug,
				routeType: "writing",
				title: item.title,
				subtitle: item.headline,
				meta: item.date,
				figure: FIGURES[item.slug],
			})),
		},
		{
			id: "edu",
			label: "Education",
			entries: showEdu
				? edu.map((item) => ({
						slug: item.slug,
						routeType: "edu",
						title: item.degree,
						subtitle: item.college,
						meta: item.period,
					}))
				: [],
		},
	]

	return sections.filter((section) => section.entries.length > 0)
}

export function findEntry(sections: SiteSection[], slug: string) {
	return sections.flatMap((section) => section.entries).find((entry) => entry.slug === slug)
}

/** The figure folder of a page, if it has one. */
export function figureFor(slug: string) {
	return FIGURES[slug]
}
