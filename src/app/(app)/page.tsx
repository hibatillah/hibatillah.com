import { Suspense } from "react"

import { NowPlaying, NowPlayingFallback } from "@/components/site/now-playing"
import { StickerBoard } from "@/components/site/sticker-board"

export default function Page() {
	return (
		<div className="a2-board">
			<div className="a2-board-content">
				<Suspense fallback={<NowPlayingFallback />}>
					<NowPlaying />
				</Suspense>
			</div>
			<StickerBoard layout="desktop" />
			<StickerBoard layout="phone" />
		</div>
	)
}
