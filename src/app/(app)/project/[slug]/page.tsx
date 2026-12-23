import { Metadata } from "next"
import { notFound } from "next/navigation"

import { BreadcrumbJsonLd } from "@/components/json-ld"
import { Detail } from "@/components/site/detail"
import profile from "@/contents/profile.json"
import { isProjectVisible } from "@/flags"
import { getContentByCategory, getContentData } from "@/lib/contents"
import { Project } from "@/lib/types"

// Every page is prerendered, so a navigation waits only briefly; that beats flashing a <Suspense> skeleton.
export const instant = false

export async function generateStaticParams() {
	const items = await getContentByCategory<Project>("projects")
	return items.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({
	params,
}: PageProps<"/project/[slug]">): Promise<Metadata> {
	const { slug } = await params
	if (!(await isProjectVisible(slug))) return {}

	const { data } = await getContentData<Project>("projects", slug)

	return {
		title: data.title,
		description: data.description,
		alternates: {
			canonical: `/project/${slug}`,
			types: { "text/markdown": `/project/${slug}.md` },
		},
		openGraph: {
			title: data.title,
			description: data.description,
			siteName: profile.title,
			url: `/project/${slug}`,
			type: "article",
		},
		twitter: {
			card: "summary_large_image",
			title: data.title,
			description: data.description,
			creator: profile.twitterHandle,
		},
	}
}

export default async function Page({ params }: PageProps<"/project/[slug]">) {
	const { slug } = await params
	if (!(await isProjectVisible(slug))) notFound()

	const { Content, data } = await getContentData<Project>("projects", slug)

	return (
		<>
			<BreadcrumbJsonLd
				items={[
					{ name: "Home", path: "/" },
					{ name: data.title, path: `/project/${slug}` },
				]}
			/>
			<Detail
				slug={slug}
				title={data.title}
				subtitle={data.headline}
				meta={[
					{ label: data.roles.length > 1 ? "Roles" : "Role", value: data.roles.join(", ") },
					{ label: "Period", value: data.period },
					...(data.links?.length
						? [
								{
									label: "Links",
									value: (
										<span className="flex flex-wrap gap-x-3">
											{data.links.map((link) => (
												<a
													key={link.url}
													href={link.url}
													target="_blank"
													rel="noreferrer"
													className="underline decoration-foreground/30 underline-offset-4"
												>
													{link.label}
												</a>
											))}
										</span>
									),
								},
							]
						: []),
				]}
				description={data.description}
				stacks={data.stacks}
				Content={Content}
			/>
		</>
	)
}
