import { Metadata } from "next"

import { BreadcrumbJsonLd } from "@/components/json-ld"
import { Detail } from "@/components/site/detail"
import profile from "@/contents/profile.json"
import { getContentByCategory, getContentData } from "@/lib/contents"
import { Experience } from "@/lib/types"

// Every page is prerendered, so a navigation waits only briefly; that beats flashing a <Suspense> skeleton.
export const instant = false

export async function generateStaticParams() {
	const items = await getContentByCategory<Experience>("work")
	return items.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
	const { slug } = await params
	const { data } = await getContentData<Experience>("work", slug)

	return {
		title: data.title,
		description: data.description,
		alternates: {
			canonical: `/work/${slug}`,
			types: { "text/markdown": `/work/${slug}.md` },
		},
		openGraph: {
			title: data.title,
			description: data.description,
			siteName: profile.title,
			url: `/work/${slug}`,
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

export default async function Page({ params }: PageProps<"/work/[slug]">) {
	const { slug } = await params
	const { Content, data } = await getContentData<Experience>("work", slug)

	return (
		<>
			<BreadcrumbJsonLd
				items={[
					{ name: "Home", path: "/" },
					{ name: data.title, path: `/work/${slug}` },
				]}
			/>
			<Detail
				slug={slug}
				title={data.title}
				subtitle={data.company}
				meta={[
					{ label: "Period", value: data.period },
					{ label: "Location", value: data.location },
				]}
				description={data.description}
				Content={Content}
			/>
		</>
	)
}
