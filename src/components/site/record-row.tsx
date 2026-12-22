"use client"

import { useState } from "react"

type Album = {
	title: string
	artist: string
	/** Picks the sleeve art and the vinyl look in site.css. */
	art: "sky" | "smoke" | "night" | "dusk"
}

/** Placeholders until the real albums are picked: never ship these titles to the live site. */
const ALBUMS: Album[] = [
	{ title: "Album 1", artist: "Artist", art: "sky" },
	{ title: "Album 2", artist: "Artist", art: "smoke" },
	{ title: "Album 3", artist: "Artist", art: "night" },
	{ title: "Album 4", artist: "Artist", art: "dusk" },
]

/** One row of record sleeves, drawn with elements. Pressing a sleeve pulls its disc out; one at a time. */
export function RecordRow() {
	const [openIndex, setOpenIndex] = useState<number | null>(null)

	return (
		<ul className="a2-records">
			{ALBUMS.map((album, index) => {
				const open = openIndex === index
				return (
					<li key={album.title} className="a2-record" data-art={album.art}>
						<button
							type="button"
							className="a2-record-button"
							aria-pressed={open}
							aria-label={`Pull out ${album.title} by ${album.artist}`}
							onClick={() => setOpenIndex(open ? null : index)}
						>
							<span className="a2-disc" aria-hidden>
								<span className="a2-disc-face">
									<span className="a2-disc-label" />
								</span>
							</span>
							<span className="a2-sleeve" aria-hidden>
								<span className="a2-sleeve-art" />
							</span>
						</button>
						<div className="a2-record-text">
							<span className="font-medium">{album.title}</span>
							<span className="text-muted-foreground">{album.artist}</span>
						</div>
					</li>
				)
			})}
		</ul>
	)
}
