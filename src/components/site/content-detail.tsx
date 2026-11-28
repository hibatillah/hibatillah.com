import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { BreadcrumbJsonLd } from "@/components/json-ld"
import { isProjectVisible } from "@/flags"
import { getContentByCategory, getContentData } from "@/lib/contents"
import { ROUTE_CATEGORY, type RouteType } from "@/lib/site-types"
import type { Education, Experience, Project, Writing } from "@/lib/types"

type Detail =
	| { routeType: "project"; data: Project }
	| { routeType: "work"; data: Experience }
	| { routeType: "writing"; data: Writing }
	| { routeType: "edu"; data: Education }

export function isRouteType(value: string): value is RouteType {
	return value in ROUTE_CATEGORY
}

/** Every `[type]/[slug]` pair, for `generateStaticParams` in the experimental layouts. */
export async function detailStaticParams() {
	const pairs = await Promise.all(
		(Object.keys(ROUTE_CATEGORY) as RouteType[]).map(async (type) => {
			const items = await getContentByCategory<{ slug: string }>(ROUTE_CATEGORY[type])
			return items.map(({ slug }) => ({ type, slug }))
		}),
	)
	return pairs.flat()
}

async function loadDetail(type: string, slug: string) {
	if (!isRouteType(type)) notFound()
	if (type === "project" && !(await isProjectVisible(slug))) notFound()

	try {
		const { Content, data } = await getContentData<Detail["data"]>(ROUTE_CATEGORY[type], slug)
		return { Content, detail: { routeType: type, data } as Detail }
	} catch {
		notFound()
	}
}

function heading({ routeType, data }: Detail) {
	switch (routeType) {
		case "project":
			return { title: data.title, subtitle: data.headline, description: data.description }
		case "work":
			return { title: data.title, subtitle: data.company, description: data.description }
		case "writing":
			return { title: data.title, subtitle: data.date, description: data.description }
		case "edu":
			return { title: data.degree, subtitle: data.college, description: data.description }
	}
}

export async function detailMetadata(type: string, slug: string): Promise<Metadata> {
	const { detail } = await loadDetail(type, slug)
	const { title, description } = heading(detail)
	return { title, description, robots: { index: false, follow: false } }
}

/** The same title, subtitle and body the main detail pages render. */
export async function ContentDetail({
	type,
	slug,
	base,
}: {
	type: string
	slug: string
	base: string
}) {
	const { Content, detail } = await loadDetail(type, slug)
	const { title, subtitle } = heading(detail)

	return (
		<>
			<BreadcrumbJsonLd
				items={[
					{ name: "Home", path: base || "/" },
					{ name: title, path: `${base}/${type}/${slug}` },
				]}
			/>
			<h1 className="text-base font-medium">{title}</h1>
			<p>{subtitle}</p>
			<Content />
		</>
	)
}
