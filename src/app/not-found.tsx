import { NotFoundMessage } from "@/components/site/not-found-message"
import { SiteFrame } from "@/components/site/site-frame"

/** For addresses no route matches; these have no layout, so it brings its own frame. */
export default function NotFound() {
	return (
		<SiteFrame>
			<NotFoundMessage />
		</SiteFrame>
	)
}
