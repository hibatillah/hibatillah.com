import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { VercelToolbar } from "@vercel/toolbar/next"
import { MotionConfig } from "motion/react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import localFont from "next/font/local"
import Script from "next/script"

import { JsonLd } from "@/components/json-ld"
import { Toaster } from "@/components/ui/sonner"
import profile from "@/contents/profile.json"
import { cn } from "@/lib/utils"
import "./globals.css"
import Provider from "./provider"

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
})

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
})

const calloveya = localFont({
	src: "../static/fonts/Calloveya.woff2",
	variable: "--font-calloveya-raw",
	display: "swap",
})

/** react-grab runs in development, and in a production build only when NEXT_PUBLIC_REACT_GRAB is "true" (read at build time). */
const loadReactGrab =
	process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_REACT_GRAB === "true"

// Live site only: in dev the beacon fails CORS on every page, and preview visits would skew the analytics.
const loadCloudflareBeacon = process.env.VERCEL_ENV === "production"

export const metadata: Metadata = {
	title: {
		default: profile.name,
		template: `%s | ${profile.title}`,
	},
	description: profile.description,
	authors: {
		name: profile.name,
		url: profile.links.github,
	},
	metadataBase: new URL(profile.url),
	alternates: {
		canonical: "./",
	},
	openGraph: {
		title: profile.title,
		description: profile.description,
		siteName: profile.title,
		url: profile.url,
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: profile.title,
		description: profile.description,
		creator: profile.links.x,
	},
}

export const viewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#FCFCFC" },
		{ media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
	],
}

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const shouldInjectToolbar = process.env.VERCEL_ENV !== "production"

	return (
		<html lang="en" suppressHydrationWarning>
			<body
				className={cn(
					"isolate font-sans antialiased",
					geistSans.variable,
					geistMono.variable,
					calloveya.variable,
				)}
			>
				<JsonLd />
				<MotionConfig reducedMotion="user">
					<Provider>
						{children}
						<Toaster />
						<Analytics />
						<SpeedInsights />
						{loadCloudflareBeacon && (
							<Script
								src="https://static.cloudflareinsights.com/beacon.min.js"
								data-cf-beacon='{"token": "95733bfa7c5a497ab02dbf9fcf2b6327"}'
								defer
							/>
						)}
						{loadReactGrab && (
							<Script
								src="//unpkg.com/react-grab/dist/index.global.js"
								crossOrigin="anonymous"
								strategy="beforeInteractive"
							/>
						)}
						{shouldInjectToolbar && <VercelToolbar />}
					</Provider>
				</MotionConfig>
			</body>
		</html>
	)
}
