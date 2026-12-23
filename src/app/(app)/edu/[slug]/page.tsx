import { Metadata } from "next"

import { BreadcrumbJsonLd } from "@/components/json-ld"
import { Detail } from "@/components/site/detail"
import profile from "@/contents/profile.json"
import { getContentByCategory, getContentData } from "@/lib/contents"
import { Education } from "@/lib/types"

// Every page is prerendered, so a navigation waits only briefly; that beats flashing a <Suspense> skeleton.
export const instant = false

export async function generateStaticParams() {
	const items = await getContentByCategory<Education>("edu")
	return items.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<"/edu/[slug]">): Promise<Metadata> {
	const { slug } = await params
	const { data } = await getContentData<Education>("edu", slug)

	return {
		title: data.degree,
		description: data.description,
		alternates: {
			canonical: `/edu/${slug}`,
			types: { "text/markdown": `/edu/${slug}.md` },
		},
		openGraph: {
			title: data.degree,
			description: data.description,
			siteName: profile.title,
			url: `/edu/${slug}`,
			type: "article",
		},
		twitter: {
			card: "summary_large_image",
			title: data.degree,
			description: data.description,
			creator: profile.twitterHandle,
		},
	}
}

export default async function Page({ params }: PageProps<"/edu/[slug]">) {
	const { slug } = await params
	const { Content, data } = await getContentData<Education>("edu", slug)

	return (
		<>
			<BreadcrumbJsonLd
				items={[
					{ name: "Home", path: "/" },
					{ name: data.degree, path: `/edu/${slug}` },
				]}
			/>
			<Detail
				slug={slug}
				title={data.degree}
				subtitle={data.college}
				meta={[
					{ label: "Period", value: data.period },
					{ label: "Score", value: data.score },
					{ label: "Location", value: data.location },
				]}
				description={data.description}
				Content={Content}
			/>
		</>
	)
}
