import { RecordRow } from "@/components/site/record-row"
import { StickerBoard } from "@/components/site/sticker-board"

export default function Page() {
	return (
		<div className="a2-board">
			<div className="a2-board-content">
				<section aria-labelledby="music-heading">
					<h2 id="music-heading" className="mb-4 text-xl/7 font-semibold tracking-tight">
						Music
					</h2>
					<RecordRow />
				</section>
			</div>
			<StickerBoard layout="desktop" />
			<StickerBoard layout="phone" />
		</div>
	)
}
