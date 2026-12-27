# ArchaldStudio

The studio site uses Vite, React and TypeScript. The production build pre-renders the home, game, press and journal pages. One read-only Vercel Function fetches official Steam announcements.

## Local preview and editing

Use Node 24, npm and Chrome. In PowerShell run these commands in this folder.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5180 --strictPort --open
```

- [Local website](http://127.0.0.1:5180/) opens the working site.
- [Local studio editor](http://127.0.0.1:5180/editor/) creates and edits studio articles. Choose **Studio (general)** or a game, set a title and date, pick a category and cover, then write the story. Leave a blank line between paragraphs. **Save locally** writes to [content/studio-posts.json](content/studio-posts.json). Use **Open saved article** to review the page.
- Each article gets a stable URL. Its slug can be edited before the first save. The date is a display date. All saved posts appear locally and are included in the next build, even if the date is in the future. Keep unreleased or sensitive material outside the repository.
- Only the development server exposes the editor. It accepts changes from the same local origin, validates the content and rejects concurrent edits. Saving a post never pushes to Git or deploys the website.
- The production branch of the existing LooperWebsite repository is connected to Vercel. Pushing to that branch can publish the site. Keep changes local until publication is authorized.

## News and updates

The home page has filters for all updates, general studio news and each released game. Game news includes authored posts and official Steam announcements. Steam posts open in a reader with a link to the original. The [Steam API handler](api/steam-news.ts) fetches up to 50 recent items per configured app from Steam’s community announcements feed. It strips embedded markup and does not accept arbitrary app IDs or remote URLs.

The function and Vercel edge each cache successful responses for five minutes. The site checks for new posts while a tab is visible. Updates can take several minutes to appear. No Steam API key or rebuild is needed for new Steam posts. The browser can retry after an outage. A small curated archive in [src/content.ts](src/content.ts) preserves the original URLs and provides offline summaries. Announcement IDs are strings. Matching IDs use the live content without duplicating the archive entry.

## Games, media and contact

1. Add approved game assets to a folder inside `public` and a ZIP in `public/press`. The studio provides the dog mark, game imagery, screenshots and trailer. The Scary Trucker trailer ends at its title before the old wishlist card.
2. In [src/content.ts](src/content.ts) add a typed `Game` to `games`. Use a unique lowercase slug, landscape key art, transparent game logo, social cover, trailer with captions, release information, modes, store, screenshots and press kit. Only add confirmed merchandise and social links.
3. For a released game on Steam, add its slug and public app ID to [shared/steam.ts](shared/steam.ts). Optionally associate specific screenshots with announcement IDs in `steamShots`. Otherwise new Steam items use the official game cover.
4. At reveal, update `showTeaser` as needed. The teaser uses an abstract mathematical knot and contains no details about any unannounced game.

The studio contact, topics and profile links are centralized in [src/content.ts](src/content.ts). The contact form assembles a mail draft in the browser. Drafts stay in memory until the visitor leaves the page. Visitors send from their own mail app or copy the message. The website has no access to the studio inbox and requires no mail credentials.

## Graphics and performance

[src/kinetic.ts](src/kinetic.ts) generates three interactive studies using instanced geometry and point fields. [src/graphics.ts](src/graphics.ts) constructs the teaser. [src/stage.ts](src/stage.ts) caps drawing resolution, adapts to slow frame times and pauses the canvases when offscreen, when the tab is hidden or while the media viewer is open.

The opening plays once per browser and can be skipped. Reduced motion, paused motion and devices without WebGL use still artwork. Sound is synthesized ambient wind and starts only by request. Fonts are bundled locally.

```powershell
npm.cmd run artwork
```

This optional command generates the community pattern, responsive stills and social preview from the actual scene code using local Chrome. Review the generated artwork when changing the scene, colors or headline.

## Verification

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run preview -- --host 127.0.0.1 --port 4181 --strictPort
```

The test command runs TypeScript, builds the site, starts a production preview and runs Playwright in Chrome. It checks motion and graphics fallbacks, trailer decoding, gallery navigation and focus, downloads, pre-rendered metadata, keyboard accessibility, news filters, fallback states, contact drafts and local post editing in isolated test folders. The editor is absent from preview builds. The preview serves the same Steam handler as Vercel.

`npm run build` writes local files only. [scripts/render-pages.mjs](scripts/render-pages.mjs) generates the static pages, sitemap, robots file and 404 page. The Vercel project uses clean URLs and the `dist` output directory. A static file server alone will use the archived news unless it also hosts the Steam function.
