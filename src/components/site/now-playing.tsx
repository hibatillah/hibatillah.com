import { NowPlayingRecord } from "@/components/site/now-playing-record"
import { getListening, type Listening } from "@/lib/spotify"

/** The music section: what is playing on Spotify now, or the last played track. Hidden when Spotify is unavailable. */
export async function NowPlaying() {
	const listening = await getListening()
	return listening ? <NowPlayingView listening={listening} /> : null
}

export function NowPlayingView({ listening }: { listening: Listening }) {
	const { track } = listening
	return (
		<section aria-labelledby="music-heading" className="a2-music">
			<h2 id="music-heading" className="a2-music-heading">
				{listening.state === "playing" ? "Now playing" : "Last played"}
				{listening.state === "last-played" ? (
					<span className="a2-music-time">{listening.playedAgo}</span>
				) : null}
			</h2>
			<NowPlayingRecord track={track} />
			<div className="a2-record-text">
				<span className="truncate font-medium" title={track.title}>
					{track.title}
				</span>
				<span
					className="truncate text-muted-foreground"
					title={`${track.artists} · ${track.album}`}
				>
					{track.artists} · {track.album}
				</span>
			</div>
			<a
				href={track.spotifyUrl}
				target="_blank"
				rel="noreferrer"
				className="a2-spotify-link"
				data-ph-capture-attribute-music={listening.state}
			>
				<img
					src="/brand/spotify-full-logo-black.svg"
					alt="Spotify"
					width={70}
					height={19}
					className="dark:hidden"
				/>
				<img
					src="/brand/spotify-full-logo-white.svg"
					alt="Spotify"
					width={70}
					height={19}
					className="hidden dark:block"
				/>
				<span>Listen on Spotify</span>
			</a>
		</section>
	)
}

/** Same footprint as the section, so nothing shifts when Spotify answers. */
export function NowPlayingFallback() {
	return (
		<div className="a2-music" aria-hidden>
			<div className="a2-music-heading invisible">Now playing</div>
			<div className="a2-record-placeholder" />
		</div>
	)
}
