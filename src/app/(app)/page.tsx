import { FigureTable } from "@/components/site/figure-table"
import { getSiteIndex } from "@/lib/site-index"

export default async function Page() {
	const sections = await getSiteIndex()

	return <FigureTable sections={sections} />
}
