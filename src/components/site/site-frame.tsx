import { Rail } from "@/components/site/rail"
import { Shell } from "@/components/site/shell"
import { getSiteIndex } from "@/lib/site-index"

/** The rail and panel around every page, including the 404. */
export async function SiteFrame({ children }: { children: React.ReactNode }) {
	const sections = await getSiteIndex()

	return <Shell rail={<Rail sections={sections} />}>{children}</Shell>
}
