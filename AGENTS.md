# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Commands

This project uses **Bun** as the package manager (required ≥1.4.4, Node ≥24.22.1).

```bash
bun dev          # Start development server, with env from the `portfolio` 1Password Environment (op run)
bun run build    # Production build
bun run start    # Serve the production build
bun check        # Typecheck (Bun built-in, TS 7); never add a `tsc` script
bun run typegen  # Generate Next route types (PageProps etc.); runs on install and before bun check in the hook
bun lint         # oxlint (type-aware, @shadcn/lint plugin)
bun lint:fix     # oxlint --fix
bun fmt          # Bun built-in formatter (config in bunfig.toml)
bun fmt --check  # check formatting without writing
```

react-grab loads in development, and in a production build only when `NEXT_PUBLIC_REACT_GRAB=true` is set at build time (`NEXT_PUBLIC_REACT_GRAB=true bun run build`, then `bun run start`).

Pre-commit hook (husky) runs `lint-staged` (`oxlint --fix` + `bun fmt` on staged files), then `bun run typegen`, `bun check` and `bun run build`. Route types (`PageProps`, `LayoutProps`) come from `next typegen`, so `bun check` fails without them; `prepare` generates them on `bun install`.

### Git workflow

This is a solo repo — **never open pull requests**. Feature branches (e.g. `preview`) are merged straight into `master` locally (`git checkout master && git merge <branch> && git push`), then deleted. Do not run `gh pr create` or the PR-based commit skills for this project.

## Architecture

**Next.js 16 App Router** portfolio site with MDX-based content management.

### Route structure

User-facing pages live under `src/app/(app)/`. Its layout renders `SiteFrame` (`src/components/site/site-frame.tsx`), which wraps every page in the shell:

- `/` — Home: five peelable stickers and one record sleeve showing what is playing on Spotify in the panel
- `/work/[slug]` — Experience detail (MDX)
- `/edu/[slug]` — Education detail (MDX)
- `/project/[slug]` — Project detail (MDX)
- `/writing/[slug]` — Writing (MDX)

Listing pages, `/explore` and the experimental `/layout/b` and `/layout/c` routes were removed.

### Site shell (layout A2)

Files are in `src/components/site/`, styles in `site.css` (class prefix `a2-`). Desktop starts at 64rem (`lg`).

- `shell.tsx` (client) — fixed rail on the left, one rounded panel on the right (`a2-home` or `a2-detail`). On phones the home page switches between the rail and the stickers with a pane pill ("Portfolio" and "Stickers"), and detail pages get a back bar plus the same pill as links home, with neither highlighted. It holds a React context with the phone pane.
- `rail.tsx` — name, role, bio, then the sections Writing, Work, Projects, Education, with the social links stuck to the bottom. The rail never scrolls on desktop, so when it does not fit, drop content. The name (`rail-title.tsx`) is the `h1` on the home page only; other pages have their own. Rows come from `getSiteIndex()` in `src/lib/site-index.ts`. Labels and years come from `railLabel` and `railYear` in `src/lib/site-types.ts`.
- `sticker-board.tsx` + `record-row.tsx` — the home board. Stickers peel off with the pointer or keyboard and reset on reload. The engine is `src/lib/peel.ts` (plain TypeScript, owns the mutable state and hands React a new snapshot each frame), and outlines, images and both layouts are in `src/lib/stickers.ts`. Each layer is drawn in design pixels (988 desktop, 390 phone) and scaled with `--k` in `site.css`; CSS picks the layout, so the server render matches the client. The panel scrolls on desktop and the page scrolls on phones. The home page shows no project figures; figures stay on detail pages.
- `now-playing.tsx` + `now-playing-record.tsx` — the music section. `getListening()` in `src/lib/spotify.ts` returns now playing, else the last played track, cached with `cacheLife({ stale: 30, revalidate: 30, expire: 60 })`, so it is a dynamic hole inside `<Suspense>`. Every track that loads is saved to the private Blob store `portfolio-spotify` (`spotify/last-track.json`, written only when the track changes), and when Spotify fails, an expired token included, the section shows that saved track as "Last played". It returns `null` (section hidden) only when nothing was ever saved. The store is connected to `portfolio-v3`, which sets `BLOB_READ_WRITE_TOKEN` on Vercel. Env: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`. All three live in the `portfolio` 1Password Environment (`raijs6a3wrcxpajxfxbw3kok6u`); `dev`, `start` and `spotify:auth` wrap themselves in `op run --environment`, and nothing reads a `.env` file. `build`, `lint`, `check` and the hooks stay unwrapped: Vercel has no `op`, and the build never calls Spotify. In Vercel the three are set as project env vars. Get the refresh token with `bun run spotify:auth` in your own terminal (redirect URI `http://127.0.0.1:8888/callback`, scopes `user-read-currently-playing` and `user-read-recently-played`). The token lasts 180 days from authorization and use does not extend it, so run the script again before then. Spotify's rules apply: the cover unaltered (no crop, overlay, blur or animation, 4px radius, 8px on desktop), the full Spotify logo at 70px or more (`public/brand/`), and a link to the track.
- `detail.tsx` — every detail page: title, subtitle, the interactive `LayeredFigure` at the top, a meta list, description, stack chips, then the MDX body with its own `<LayeredFigure>` suppressed.
- `src/app/not-found.tsx` (unmatched addresses) wraps the message in `SiteFrame`; `src/app/(app)/not-found.tsx` (a page calling `notFound()`) does not, because the layout already does.

### Content system

All portfolio content lives in `src/contents/`:

- `profile.json` — Central config: `url` (the canonical site origin, `https://hibatillah.com` — cascades to `metadataBase`, canonical URLs, OG image URLs, `sitemap.ts`, `json-ld.tsx`, and the robots.txt `Host:`/`Sitemap:` lines, so changing it re-points the whole site), name, description, `twitterHandle` (e.g. `@handle`), and social links. Referenced in `next.config.ts` for `/links/:label` redirects (`mailto:` entries are filtered out). The `featured` field exists but the current home page does not read from it — it's vestigial.
- `edu/`, `work/`, `projects/`, `writings/` — MDX files with YAML frontmatter matching types in `src/lib/types.ts`. The filename is the slug, and the page route (`/project/<slug>`, `/writing/<slug>`) must use the same slug.

Content is loaded via two server functions in `src/lib/contents.ts`:

- `getContentByCategory<T>(category)` — Returns all frontmatter objects for a category
- `getContentData<T>(category, slug)` — Returns `{ Content, data }` for a specific MDX file. Throws a readable error if the slug doesn't exist.

`ContentCategory` is `"edu" | "work" | "projects" | "writings"`. MDX frontmatter is exported as `frontmatter` via `remark-mdx-frontmatter`. Type definitions (`Experience`, `Education`, `Project`, `Writing`) are in `src/lib/types.ts`. Renaming a slug needs a redirect in `next.config.ts` (see `renamedProjects`).

### Images and figures

Local images live under `src/static/{edu,work,project}/` and can be imported as `StaticImageData` (Next.js makes blur placeholders for static imports). No page imports one at the moment. There is no remote image CDN, so `next.config.ts` has no `images.remotePatterns`. `sharp` stays for production image optimization.

Figures in MDX come from two sources:

- **mdxcn components**, registered in `src/mdx-components.tsx`: `Callout`, `GraphBoard`, `GraphCheck`, `GraphFlow`, `GraphRank`, `GraphSpec`, `GraphTable`, `GraphTimeline`, `GraphTree`, `Quote`, `Terminal`. Every figure is borderless through the wrapper. Visual rules are in `DESIGN.md` under "Figures".
- **`<LayeredFigure name="x" />`**, a hoverable SVG. It reads `public/figures/x/` and needs exactly `x.svg`, `x.layers.json` and `x-annotated.png`. Every layer id in the JSON must exist in the SVG, or loading throws. Touch devices get the annotated image with every layer's title and description as text below it. Details are in `src/lib/layered-figure.ts`.

### UI components

- `src/components/ui/` — shadcn-style primitives (built on **Base UI** `@base-ui/react`, not Radix). Custom SVG icon components live under `src/components/ui/svgs/`.
- `src/mdx-components.tsx` — MDX component map. The wrapper is `div.mdx-content.typeset.typeset-portfolio` around a borderless `GraphFrameProvider`. `ImageFrame`, `ImageFrameGrid` and `TextLink` are placeholder stand-ins until no page uses them. Headings render as plain tags (no self-anchors).
- **Motion** (`motion/react`) drives the mdxcn figure animations, under a root `MotionConfig reducedMotion="user"`. `@/lib/animations` is imported only by `ui/card.tsx`, which no page uses.
- Theme switching via `@ecosy/next-themes` (a React 19-compatible fork).

### Fonts

Three fonts are loaded in `src/app/layout.tsx`:

- `Geist` (sans) and `Geist_Mono` from `next/font/google`, exposing `--font-geist-sans` and `--font-geist-mono`.
- `Calloveya` (signature script) from `next/font/local` at `src/static/fonts/Calloveya.woff2`. The next/font CSS variable is `--font-calloveya-raw`; the Tailwind theme remaps it to `--font-calloveya` in `globals.css` (the rename avoids a self-referencing CSS variable). Use the `font-calloveya` Tailwind utility. No component uses it at the moment.

### SEO & metadata

The root `metadata` in `src/app/layout.tsx` uses a title template: `{ default: profile.name, template: "%s | ${profile.title}" }`. Detail pages pass `title`/`description` from their `generateMetadata` and inherit the brand suffix; each also sets a top-level `description`.

- **Structured data** — `src/components/json-ld.tsx` exports `JsonLd` (one `application/ld+json` `@graph` of `Person` + `WebSite` + `ProfilePage` from `profile.json`, with `sameAs` linking social profiles; rendered once in the root layout body — the entity grounding that lets answer engines attribute the site to the name) and `BreadcrumbJsonLd` (a `BreadcrumbList` rendered by each detail page as a flat `Home › <title>` trail — there is no category listing page, so never link a non-existent `/projects`).
- **OG images** — generated with `next/og` (`ImageResponse` + Satori) via a shared renderer in `src/lib/og.tsx` (`renderOgImage`, `OgFrame`, `OG_SIZE`, `OG_CONTENT_TYPE`; `OgFrameProps` is `{ eyebrow, title, description }`). Route files: `src/app/opengraph-image.tsx` (home) and `src/app/(app)/{project,work,edu,writing}/[slug]/opengraph-image.tsx` (per-item, data via `getContentData`). Fonts load from bundled **`.ttf`** files in `src/static/fonts/og/` (Satori cannot read the `.woff2` used elsewhere). Next serves dynamic OG images at a hashed URL (e.g. `opengraph-image-1shh5a?<hash>`), not the clean path.
  - **Satori `tw` caveat**: Satori supports only a subset of Tailwind. Arbitrary `font-[...]` (font-family), arbitrary `tracking-[...]` (letter-spacing), `text-pretty`, and `-950` color shades are **silently dropped**. Use inline `style` for `fontFamily` and `letterSpacing`; everything else (sizes, named + arbitrary `bg-[#hex]`/`text-[#hex]` colors, `leading-[...]`) works via `tw`. The `tw` prop is enabled by a `declare module "react"` augmentation in `og.tsx`.
- **`manifest.ts`** — minimal web manifest (`display: "browser"`, not a PWA), theme/background `#FCFCFC`, reusing `icon.png`.
- **`robots.txt`** (`src/app/robots.txt/route.ts`, a hand-built route handler — **not** the `robots.ts` metadata file, which can't emit a `Content-Signal:` line) — allow-all plus an explicit `aiCrawlers` allow-list (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, …) welcoming answer engines by name; sets `host`, links `sitemap.xml`, and declares Content Signals (`Content-Signal: search=yes, ai-input=no, ai-train=no`) per [contentsignals.org](https://contentsignals.org).
- **`sitemap.ts`** — home + every detail route, URLs built from frontmatter `slug`. (Note: `llms.txt` and the `.md` endpoints are deliberately **not** in the sitemap — `llms.txt` is a root-convention file like `robots.txt`, and the `.md` routes are alternate representations of pages already listed.)

### Unknown detail URLs

`src/proxy.ts` answers 404 for a `/project|work|edu|writing/<slug>` with no MDX file, because with Cache Components `notFound()` inside a page still returns 200. The slug list is `CONTENT_SLUGS`, written into the build by `next.config.ts` and read through `src/lib/known-slugs.ts`. In dev the proxy skips the check, so a new MDX file works without a restart. The proxy also redirects a trailing slash on these routes, since `skipTrailingSlashRedirect` (needed by PostHog) turns off Next's redirect.

### Agent & LLM accessibility

Beyond search SEO, the site exposes machine-readable representations for autonomous agents:

- **`/llms.txt`** (`src/app/llms.txt/route.ts`) — a curated, grouped markdown map of the site (per [llmstxt.org](https://llmstxt.org)), generated from the MDX content via `getContentByCategory`. Each entry links to the page's `.md` endpoint. Discovered by convention at the root.
- **Markdown endpoints** — `/project/<slug>.md`, `/work/<slug>.md`, `/edu/<slug>.md`, `/writing/<slug>.md` return the raw MDX (frontmatter + prose, ESM `import`s stripped) as `text/markdown`. Served by `src/app/raw/[type]/[slug]/route.ts`, reached via `*.md` → `/raw/[type]/[slug]` rewrites in `next.config.ts` (the handler's `TYPE_TO_CATEGORY` maps `project→projects`, `work→work`, `edu→edu`, `writing→writings`). The page-route slug must equal the MDX filename for both the page and its `.md` endpoint to resolve.
- **Self-advertised alternates** — each detail page's `generateMetadata` sets `alternates.types["text/markdown"]` so the rendered HTML carries `<link rel="alternate" type="text/markdown" href="…/<slug>.md">` (the web-standard way to point agents at the markdown version). A page-level `alternates` replaces the inherited root one, so each detail page re-declares its own `canonical` there too.
- **`Link` response headers (RFC 8288)** — `headers()` in `next.config.ts` adds an HTTP `Link` header so agents discover the machine-readable representations without parsing HTML: home → `</llms.txt>; rel="describedby"`, each detail page → `</<type>/<slug>.md>; rel="alternate"; type="text/markdown"` (the header twin of the in-HTML alternate; Next interpolates the `:slug` source param into the header value).
- **Markdown content negotiation** (`src/proxy.ts` — Next 16 renamed the `middleware` file convention to `proxy`; the exported fn is `proxy`, `config.matcher` unchanged) — when a request carries `Accept: text/markdown`, the proxy rewrites (URL-preserving) `/` → `/llms.txt` and `/project|work|edu|writing/<slug>` → `/raw/<type>/<slug>`. Browsers (`Accept: text/html`) fall through to HTML. The matcher's `[^/.]+` excludes `<slug>.md` paths (those go through the `next.config.ts` rewrites instead). `llms.txt`'s route branches its `Content-Type` on the same `Accept` header so direct human visits stay `text/plain` (viewable) while negotiated requests get `text/markdown`; both it and the raw handler send `Vary: Accept`.

### Key conventions

- Linter: **oxlint** (`oxlint.config.ts`, TS config) with the alpha `@shadcn/lint` JS plugin; all shadcn rules are at `warn` until findings are triaged. Formatter: **`bun fmt`** (`[fmt]` in `bunfig.toml`) with Tailwind class sorting (`cn`, `cva`, `tw`). Typecheck: `bun check` (Bun built-in). `bun lint` is not used — Bun 1.4.4 has no `bun lint`, so linting stays on oxlint.
- `cn()` comes from the `cn` package, re-exported by `@/lib/utils`; there is no `clsx`/`tailwind-merge`.
- **Cache Components** (`cacheComponents` + `partialPrefetching`, Rust React Compiler, `agentUpgrade: "security"` in `next.config.ts`): dynamic data must sit behind `"use cache"` or `<Suspense>`, and detail pages declare `generateStaticParams`. Flags render through `isProjectVisible`/`is*Visible` in `src/flags.ts`, which read Global Config via a cached (`cacheLife("minutes")`) helper — never call `flag()` while rendering (it reads headers). The `flag()` definitions only feed the Toolbar discovery route, so Toolbar overrides do not change rendered pages.
- Flags read booleans via `@vercel/global-config` (the renamed Edge Config).
- **Analytics** is PostHog only (Vercel Analytics, Speed Insights and the Cloudflare beacon were removed). `src/instrumentation-client.ts` calls `posthog.init` only when `NEXT_PUBLIC_POSTHOG_KEY` is set and `NEXT_PUBLIC_VERCEL_ENV` is `production`, so dev and previews send nothing. It runs cookieless (`cookieless_mode: "always"`, no person profiles, no replay) and goes through the `/ingest` rewrites in `next.config.ts` (hosts in `src/lib/posthog-hosts.ts`, `NEXT_PUBLIC_POSTHOG_HOST` for the EU region). Autocapture, heatmaps, exceptions and web vitals are on. Named events go through the typed `trackEvent` in `src/lib/analytics.ts` (`sticker_peeled`, `stickers_reset`, `theme_changed`); links carry `data-ph-capture-attribute-*` properties (`rail-link`, `social`, `music`) instead, so server components need no client code.
- Prose styling: shadcn Typeset lives in `src/app/typeset.css` (preset `typeset-portfolio`, values from `DESIGN.md`). The MDX wrapper applies it, so page text needs no classes. Figures opt out through `data-slot="graph"` on the `Graph` root; a new non-prose component in MDX needs a `data-slot` or `not-typeset` too.
- React Compiler is enabled (`reactCompiler: true` in `next.config.ts`) — avoid manual `useMemo`/`useCallback`.
- `better-all` is available for concurrent async with named keys, but chaining `this.$.foo` between named tasks currently breaks the type inference — extract downstream work outside the `all({})` block instead.
- Path alias `@/` maps to `src/`. Always use `@/` imports, never relative `../` paths.
- MDX files support GFM and frontmatter out of the box via remark plugins.
- Twitter `creator` metadata uses `profile.twitterHandle` (the `@handle` string), not `profile.links.x` (a full URL).
- `headers()` in `next.config.ts` sets baseline security headers on every route (`source: "/(.*)"`) — HSTS (`includeSubDomains; preload`), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` — alongside the per-route `Link` headers. No `Content-Security-Policy` yet (would need care around Next inline styles / OG).

### Adding new content

Create an MDX file in the matching `src/contents/` subdirectory with frontmatter that matches its type in `src/lib/types.ts`. The slug is the filename, and the new page appears in `sitemap.ts` and `llms.txt` by itself. Add a static-image import only if the page needs one.

### Writing content

Copy on this site is the owner's own voice and facts, so these rules come before style:

- **Voice.** Write explanations and stories with the local `hibatillah-tone` skill (`.claude/skills/hibatillah-tone/`, not tracked), then run `uv run python -I .claude/skills/hibatillah-tone/check-voice.py <files>` until it prints `clean`. Not for code, comments, commits or chat.
- **Facts.** Use only what comes from a repository, a published page, or the owner's message. Add no reason, result or judgment to make a sentence flow. Every number carries its date, machine or sample size, and every status (paused, never adopted, not live) stays in its own sentence.
- **Privacy.** `.claude/hidden-names.md` is private and gitignored: never copy its contents into a tracked file. It lists the hidden names (clients, offices, hospitals, codenames); never write them in copy, slugs, filenames, alt text or metadata.
- **Review.** After editing copy, run the `content-reviewer` subagent (`.claude/agents/`, not tracked), then `bun fmt` and `bun check`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
