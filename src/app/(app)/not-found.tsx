import { NotFoundMessage } from "@/components/site/not-found-message"

/** For a page that calls `notFound()`; the layout around it already draws the frame. */
export default function NotFound() {
	return <NotFoundMessage />
}
