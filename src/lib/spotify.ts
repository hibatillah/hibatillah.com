import { get, put } from "@vercel/blob"
import { cacheLife } from "next/cache"

/**
 * What the owner is listening to on Spotify, for the home page.
 *
 * Needs SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN (see
 * scripts/spotify-auth.ts). The refresh token lasts 180 days from the authorization and is
 * not extended by use, so it has to be renewed by running the script again.
 *
 * Every track that loads is saved to a private Vercel Blob, so when Spotify stops answering
 * (an expired token included) the section keeps showing the last track as "Last played".
 */

export type ListeningTrack = {
	title: string
	artists: string
	album: string
	/** Spotify-provided cover art, shown unaltered. */
	coverUrl: string
	coverWidth: number
	coverHeight: number
	/** The track on the Spotify service; Spotify's rules require a link back. */
	spotifyUrl: string
}

export type Listening =
	| { state: "playing"; track: ListeningTrack }
	| { state: "last-played"; track: ListeningTrack; playedAt: string; playedAgo: string }

type SpotifyImage = { url: string; width: number | null; height: number | null }

type SpotifyTrack = {
	type: "track"
	name: string
	is_local: boolean
	artists: { name: string }[]
	album: { name: string; images: SpotifyImage[] }
	external_urls: { spotify?: string }
}

type CurrentlyPlaying = {
	is_playing: boolean
	currently_playing_type: "track" | "episode" | "ad" | "unknown"
	item: SpotifyTrack | null
}

type RecentlyPlayed = { items: { track: SpotifyTrack; played_at: string }[] }

const TOKEN_URL = "https://accounts.spotify.com/api/token"
const API_URL = "https://api.spotify.com/v1"
/** Smallest cover edge: the sleeve is 184px, so 2x screens need 368; Spotify usually sends 640, 300 and 64. */
const MIN_COVER_SIZE = 368
/** Pathname of the last track in the private Blob store connected to the project. */
const LAST_TRACK_PATH = "spotify/last-track.json"

type SavedTrack = { track: ListeningTrack; playedAt: string }

/** The last track this instance saved, so an unchanged track is not written again. */
let lastSavedUrl: string | null = null

/**
 * Now playing, or else the last played track. When Spotify fails (missing credentials, an
 * expired or revoked token, a quota stop, an outage) it falls back to the last saved track;
 * `null`, which hides the music section, only when nothing was ever saved.
 * Cached for about half a minute, so visitors share one round of Spotify calls.
 */
export async function getListening(): Promise<Listening | null> {
	"use cache"
	cacheLife({ stale: 30, revalidate: 30, expire: 60 })

	const fresh = await fetchFromSpotify()
	if (fresh) {
		await saveLastTrack(fresh.saved)
		return fresh.listening
	}
	const saved = await readLastTrack()
	if (!saved) return null
	return {
		state: "last-played",
		track: saved.track,
		playedAt: saved.playedAt,
		playedAgo: timeAgo(saved.playedAt),
	}
}

async function fetchFromSpotify(): Promise<{ listening: Listening; saved: SavedTrack } | null> {
	const accessToken = await getAccessToken()
	if (!accessToken) return null

	const current = await spotifyGet<CurrentlyPlaying>("/me/player/currently-playing", accessToken)
	if (current?.is_playing && current.currently_playing_type === "track" && current.item) {
		const track = toListeningTrack(current.item)
		if (track) {
			// Saved as played now, so a later fallback says how long ago it was last heard.
			return {
				listening: { state: "playing", track },
				saved: { track, playedAt: new Date().toISOString() },
			}
		}
	}

	const recent = await spotifyGet<RecentlyPlayed>("/me/player/recently-played?limit=1", accessToken)
	const lastPlayed = recent?.items[0]
	const track = lastPlayed ? toListeningTrack(lastPlayed.track) : null
	if (!track || !lastPlayed) return null
	const playedAt = lastPlayed.played_at
	return {
		listening: { state: "last-played", track, playedAt, playedAgo: timeAgo(playedAt) },
		saved: { track, playedAt },
	}
}

/** Writes only when the track changed. A failed write is logged and never hides the section. */
async function saveLastTrack(saved: SavedTrack) {
	if (saved.track.spotifyUrl === lastSavedUrl) return
	try {
		await put(LAST_TRACK_PATH, JSON.stringify(saved), {
			access: "private",
			addRandomSuffix: false,
			allowOverwrite: true,
			contentType: "application/json",
		})
		lastSavedUrl = saved.track.spotifyUrl
	} catch (error) {
		console.error("Saving the last Spotify track failed:", error)
	}
}

async function readLastTrack(): Promise<SavedTrack | null> {
	try {
		const result = await get(LAST_TRACK_PATH, { access: "private", useCache: false })
		if (result?.statusCode !== 200) return null
		const saved = (await new Response(result.stream).json()) as SavedTrack
		lastSavedUrl = saved.track.spotifyUrl
		return saved
	} catch (error) {
		console.error("Reading the last Spotify track failed:", error)
		return null
	}
}

/** "5 minutes ago", "yesterday". Computed inside the cache, so it can be up to a minute old. */
function timeAgo(isoTime: string) {
	const secondsAgo = Math.max(0, (Date.now() - new Date(isoTime).getTime()) / 1000)
	const units: [Intl.RelativeTimeFormatUnit, number][] = [
		["year", 31536000],
		["month", 2592000],
		["week", 604800],
		["day", 86400],
		["hour", 3600],
		["minute", 60],
	]
	const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
	for (const [unit, seconds] of units) {
		if (secondsAgo >= seconds) return format.format(-Math.floor(secondsAgo / seconds), unit)
	}
	return "just now"
}

async function getAccessToken() {
	const clientId = process.env.SPOTIFY_CLIENT_ID
	const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
	const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN
	if (!clientId || !clientSecret || !refreshToken) return null

	try {
		const response = await fetch(TOKEN_URL, {
			method: "POST",
			headers: {
				Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken }),
		})
		const body = (await response.json()) as {
			access_token?: string
			refresh_token?: string
			error?: string
		}
		if (!response.ok || !body.access_token) {
			// invalid_grant: the token expired after 180 days or was revoked. Run scripts/spotify-auth.ts again.
			console.error(
				`Spotify token refresh failed (${response.status}): ${body.error ?? "no access token"}`,
			)
			return null
		}
		if (body.refresh_token && body.refresh_token !== refreshToken) {
			// Spotify sometimes rotates the token; the old one then stops working.
			console.warn(
				"Spotify sent a new refresh token. Update SPOTIFY_REFRESH_TOKEN with scripts/spotify-auth.ts.",
			)
		}
		return body.access_token
	} catch (error) {
		console.error("Spotify token refresh failed:", error)
		return null
	}
}

/** GET a Spotify endpoint. `null` for 204 (nothing playing) and for every failure, which hides the section. */
async function spotifyGet<T>(path: string, accessToken: string): Promise<T | null> {
	try {
		const response = await fetch(`${API_URL}${path}`, {
			headers: { Authorization: `Bearer ${accessToken}` },
		})
		if (response.status === 204) return null
		if (!response.ok) {
			// A 429 with QUOTA_EXCEEDED must not be retried; the cache window already spaces the next attempt.
			console.error(`Spotify ${path} failed (${response.status})`)
			return null
		}
		return (await response.json()) as T
	} catch (error) {
		console.error(`Spotify ${path} failed:`, error)
		return null
	}
}

/** Local files and tracks without usable artwork or a Spotify link are skipped. */
function toListeningTrack(track: SpotifyTrack): ListeningTrack | null {
	const spotifyUrl = track.external_urls.spotify
	if (track.is_local || !spotifyUrl) return null
	const images = [...track.album.images].sort(
		(first, second) => (first.width ?? 0) - (second.width ?? 0),
	)
	const cover = images.find((image) => (image.width ?? 0) >= MIN_COVER_SIZE) ?? images.at(-1)
	if (!cover) return null
	return {
		title: track.name,
		artists: track.artists.map((artist) => artist.name).join(", "),
		album: track.album.name,
		coverUrl: cover.url,
		coverWidth: cover.width ?? 640,
		coverHeight: cover.height ?? 640,
		spotifyUrl,
	}
}
