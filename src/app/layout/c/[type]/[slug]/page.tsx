import { ContentDetail, detailMetadata, detailStaticParams } from "@/components/site/content-detail"

type Props = { params: Promise<{ type: string; slug: string }> }

export const generateStaticParams = detailStaticParams

export async function generateMetadata({ params }: Props) {
	const { type, slug } = await params
	return detailMetadata(type, slug)
}

export default async function Page({ params }: Props) {
	const { type, slug } = await params
	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
			<ContentDetail type={type} slug={slug} base="/layout/c" />
		</div>
	)
}
