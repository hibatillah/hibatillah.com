/**
 * One-time Spotify login for the home page's now playing section.
 *
 * 1. In the Spotify Developer Dashboard, add the redirect URI http://127.0.0.1:8888/callback.
 * 2. SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET come from the `portfolio` 1Password Environment;
 *    the package script wraps this file in `op run`.
 * 3. In your own terminal (it prints a secret), run `bun run spotify:auth`, open the URL, approve.
 * 4. Add the printed token as SPOTIFY_REFRESH_TOKEN to the `portfolio` Environment and to Vercel.
 *
 * The refresh token lasts 180 days; run this again before it runs out.
 */

import { createServer } from "node:http"

const PORT = 8888
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`
const SCOPES = ["user-read-currently-playing", "user-read-recently-played"]

const clientId = process.env.SPOTIFY_CLIENT_ID
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET
if (!clientId || !clientSecret) {
	console.error(
		"SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are missing: add them to the portfolio 1Password Environment.",
	)
	process.exit(1)
}

const state = crypto.randomUUID()
const authorizeUrl = new URL("https://accounts.spotify.com/authorize")
authorizeUrl.search = new URLSearchParams({
	response_type: "code",
	client_id: clientId,
	scope: SCOPES.join(" "),
	redirect_uri: REDIRECT_URI,
	state,
}).toString()

/** Answers Spotify's redirect, trades the code for tokens, prints the refresh token, then exits. */
async function handleCallback(requestUrl: string): Promise<[number, string]> {
	const url = new URL(requestUrl, REDIRECT_URI)
	if (url.pathname !== "/callback") return [404, "Not found"]
	if (url.searchParams.get("state") !== state) return [400, "State mismatch"]
	const code = url.searchParams.get("code")
	if (!code) return [400, `Spotify said: ${url.searchParams.get("error") ?? "no code"}`]

	const response = await fetch("https://accounts.spotify.com/api/token", {
		method: "POST",
		headers: {
			Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: new URLSearchParams({
			grant_type: "authorization_code",
			code,
			redirect_uri: REDIRECT_URI,
		}),
	})
	const body = (await response.json()) as { refresh_token?: string; error?: string }
	if (!response.ok || !body.refresh_token) {
		console.error(`Token exchange failed (${response.status}): ${body.error ?? "no refresh token"}`)
		return [500, "Token exchange failed, see the terminal."]
	}

	const today = new Date().toISOString().slice(0, 10)
	const renewBy = new Date(Date.now() + 170 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
	console.log(`\nSPOTIFY_REFRESH_TOKEN=${body.refresh_token}\n`)
	console.log(`Authorized ${today}. Run this again before ${renewBy}.`)
	return [200, "Done. The refresh token is in the terminal; you can close this tab."]
}

const server = createServer((request, response) => {
	handleCallback(request.url ?? "/")
		.then(([status, message]) => {
			response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" }).end(message)
			if (status !== 404) server.close()
		})
		.catch((error: unknown) => {
			console.error(error)
			response.writeHead(500).end("Failed, see the terminal.")
			server.close()
		})
})
server.listen(PORT, "127.0.0.1")

console.log(`Open this URL and approve:\n\n${authorizeUrl}\n`)
