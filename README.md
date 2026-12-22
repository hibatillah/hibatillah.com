## Portfolio

My portfolio site. A fixed rail on the left lists every page, with writing, work, projects and education. A rounded panel on the right shows the home page, a board of stickers you can peel off with a row of records, or a detail page written in MDX. On phones, a pill switches between the list and the stickers. It has dark mode.

### Stack

- Next.js 16 (App Router, Cache Components, React Compiler, Turbopack)
- React 19
- Tailwind CSS v4
- Motion (motion/react) for figure animation
- shadcn/ui with Base UI, mdxcn figures
- MDX with `remark-gfm` and `remark-mdx-frontmatter`
- `next/og` Open Graph images, schema.org JSON-LD structured data
- Bun (`bun fmt`, `bun check`), oxlint

### Running it

```bash
bun install
bun dev                                  # development server
bun run build && bun run start           # production build
NEXT_PUBLIC_REACT_GRAB=true bun run build # production build with react-grab
```

### AI & agent relevancy

The site is built to be read by LLMs and autonomous agents, not just search crawlers:

- **`/llms.txt`**: a curated markdown map of the site, linking each page to its raw `.md` version.
- **Markdown endpoints**: append `.md` to any detail URL (`/project/<slug>.md`, `/work/<slug>.md`, `/edu/<slug>.md`, `/writing/<slug>.md`) to get the raw MDX content instead of rendered HTML. A request with `Accept: text/markdown` gets the same content at the normal URL.
- **Structured data**: schema.org JSON-LD (`Person` + `WebSite` + `ProfilePage`) and `next/og` Open Graph images on every page.
- **AI-crawler friendly**: `robots.txt` explicitly welcomes GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and others.
