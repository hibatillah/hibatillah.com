"use client"

import { useState } from "react"

import type { ListeningTrack } from "@/lib/spotify"

/**
 * The sleeve with the real cover, and our own disc behind it. Pressing pulls the disc out.
 * Only the disc moves: Spotify's rules forbid animating, cropping or overlaying the artwork.
 */
export function NowPlayingRecord({ track }: { track: ListeningTrack }) {
	const [open, setOpen] = useState(false)

	return (
		<button
			type="button"
			className="a2-record-button"
			aria-pressed={open}
			aria-label={`Pull out the record of ${track.title} by ${track.artists}`}
			onClick={() => setOpen(!open)}
		>
			<span className="a2-disc" aria-hidden>
				<span className="a2-disc-face">
					<span className="a2-disc-label" />
				</span>
			</span>
			<img
				className="a2-sleeve-cover"
				src={track.coverUrl}
				width={track.coverWidth}
				height={track.coverHeight}
				alt={`Cover of ${track.album}`}
			/>
		</button>
	)
}
