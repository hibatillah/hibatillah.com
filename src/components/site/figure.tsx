import { readFile } from "node:fs/promises"
import path from "node:path"

async function readFigureSvg(name: string) {
	"use cache"
	return readFile(path.join(process.cwd(), "public", "figures", name, `${name}.svg`), "utf8")
}

/**
 * The page's figure as plain inline SVG, so the `fig` tokens in `site.css` can give it a real dark
 * theme (no invert filter). Server-only: it reads `public/figures/<name>/<name>.svg`.
 */
export async function FigureSvg({ name }: { name: string }) {
	const svg = await readFigureSvg(name)

	return (
		<div
			aria-hidden
			className="a2-svg"
			// Trusted SVG from public/figures in this repo.
			dangerouslySetInnerHTML={{ __html: svg }}
		/>
	)
}
