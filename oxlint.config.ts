import { defineConfig } from "oxlint"

export default defineConfig({
	categories: {
		correctness: "warn",
	},
	options: {
		typeAware: true,
		typeCheck: true,
	},
	plugins: ["nextjs", "import", "jsdoc", "react"],
	jsPlugins: ["@shadcn/lint"],
	rules: {
		"eslint/no-unused-vars": "warn",
		"typescript/no-deprecated": "warn",
		"jsdoc/check-tag-names": "warn",
		"shadcn/no-unknown-classes": "off",
		"shadcn/require-static-classes": "warn",
		"shadcn/no-arbitrary-values": "off",
		"shadcn/no-raw-colors": "warn",
		"shadcn/no-inline-styles": "warn",
		"shadcn/no-restyle": "off",
	},
	overrides: [
		{
			// Logos need their own colors and SVG style props
			files: ["src/components/ui/svgs/**"],
			rules: {
				"shadcn/no-raw-colors": "off",
				"shadcn/no-inline-styles": "off",
				"shadcn/no-arbitrary-values": "off",
				"shadcn/require-static-classes": "off",
			},
		},
		{
			// The peel engine writes styles every frame, and each sticker image is drawn twice inside clip paths
			files: ["src/components/site/sticker-board.tsx"],
			rules: {
				"shadcn/no-inline-styles": "off",
				"nextjs/no-img-element": "off",
			},
		},
		{
			// Spotify's cover and logo are shown exactly as delivered; next/image would re-encode them
			files: ["src/components/site/now-playing.tsx", "src/components/site/now-playing-record.tsx"],
			rules: {
				"nextjs/no-img-element": "off",
			},
		},
		{
			// Satori drops `tw` font-family and letter-spacing classes, so the OG renderer sets them inline (see AGENTS.md)
			files: ["src/lib/og.tsx"],
			rules: {
				"shadcn/no-inline-styles": "off",
			},
		},
		{
			// Tick and series classes come from toneClass/seriesTone in graph-motion.ts, which return static strings
			files: ["src/components/graph-*.tsx"],
			rules: {
				"shadcn/require-static-classes": "off",
			},
		},
		{
			// Frame transforms and Satori `tw` need arbitrary values
			files: ["src/components/image-frame.tsx", "src/lib/og.tsx"],
			rules: {
				"shadcn/no-arbitrary-values": "off",
			},
		},
	],
	ignorePatterns: ["node_modules/**", ".next/**", "public/**", "next-env.d.ts"],
})
