"use client"

import { useEffect, useState } from "react"

import { trackEvent } from "@/lib/analytics"
import { type Cue, PeelEngine, type PointerInput } from "@/lib/peel"
import { type BoardLayout, BOARDS } from "@/lib/stickers"

const CUES: Record<Cue, string> = {
	idle: "Pull a sticker from its edge to peel it off",
	held: "Let go to stick it down",
	keyboard: "Arrow keys move it, Enter sticks it down, Escape puts it back",
	middle: "Start from the edge, not the middle",
}

function toPointerInput(event: React.PointerEvent<HTMLElement>): PointerInput {
	return {
		button: event.button,
		pointerType: event.pointerType,
		pointerId: event.pointerId,
		clientX: event.clientX,
		clientY: event.clientY,
		target: event.currentTarget,
	}
}

/**
 * Peelable stickers over the home board. The layer is drawn in design pixels and scaled with `--k`
 * in CSS, so the server render matches the client and nothing jumps. CSS shows one layout per width.
 */
export function StickerBoard({ layout }: { layout: BoardLayout }) {
	const board = BOARDS[layout]
	const [engine] = useState(() => new PeelEngine(board.placements))
	const [snapshot, setSnapshot] = useState(() => engine.snapshot())

	useEffect(() => {
		const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
		const updateCalm = () => engine.setCalm(reducedMotion.matches)
		updateCalm()
		reducedMotion.addEventListener("change", updateCalm)
		const unsubscribe = engine.subscribe(setSnapshot)
		const stopPeelEvents = engine.onPeelOff((sticker, input) =>
			trackEvent("sticker_peeled", { sticker, input }),
		)
		return () => {
			reducedMotion.removeEventListener("change", updateCalm)
			unsubscribe()
			stopPeelEvents()
			engine.destroy()
		}
	}, [engine])

	return (
		<div
			className="a2-stickers"
			data-layout={layout}
			style={{ "--base": board.baseWidth, "--cue-top": board.cueTop } as React.CSSProperties}
		>
			<div className="a2-sticker-layer" ref={(element) => engine.setLayer(element)}>
				{snapshot.stickers.map((frame, index) => (
					<button
						key={frame.id}
						type="button"
						className="a2-sticker"
						data-edge={frame.edge ? "" : undefined}
						data-raised={frame.raised ? "" : undefined}
						aria-label={frame.label}
						style={frame.box}
						onKeyDown={(event) => engine.keyDown(index, event)}
						onBlur={() => engine.blur(index)}
					>
						<span className="a2-sticker-front" style={frame.front}>
							<img src={frame.imageSource} alt="" draggable={false} />
							<span className="a2-sticker-shine" />
						</span>
						{frame.flaps.map((fold, foldIndex) => (
							<span key={foldIndex} className="a2-sticker-flap-wrap" style={fold.wrap}>
								<span className="a2-sticker-flap" style={fold.flap}>
									<img src={frame.imageSource} alt="" draggable={false} />
								</span>
							</span>
						))}
						{/* Full outline above front and flap, so a curl never clips the element under the pointer. */}
						<span
							className="a2-sticker-hit"
							style={frame.hit}
							onPointerDown={(event) => engine.pointerDown(index, toPointerInput(event))}
							onPointerMove={(event) => engine.pointerMove(index, toPointerInput(event))}
							onPointerUp={() => engine.pointerUp(index)}
							onPointerCancel={() => engine.pointerUp(index)}
							onPointerLeave={() => engine.pointerLeave(index)}
						/>
					</button>
				))}
			</div>

			<div className="a2-sticker-cue">
				<p role="status">{CUES[snapshot.cue]}</p>
				{snapshot.moved ? (
					<button
						type="button"
						onClick={() => {
							engine.reset()
							trackEvent("stickers_reset")
						}}
					>
						Put stickers back
					</button>
				) : null}
			</div>
		</div>
	)
}
