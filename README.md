# ArchaldStudio

[archaldstudio.com](https://archaldstudio.com) is a static React and TypeScript site built with Vite. It uses the existing Vercel project. Production serves pre-rendered HTML from `dist` with clean URLs. There is no database or account system.

## Local workflow

Use Node 22.12+ or Node 24, npm and Chrome.

```sh
npm ci
npm run dev
npm run lint
npm test
```

`npm test` builds the site, starts a local preview and runs Playwright tests at desktop and mobile sizes. The checks include trailer decoding, the media dialog, keyboard controls, the press download, pre-rendered metadata, motion preferences and axe scans.

For a manual production check, run `npm run build` followed by `npm run preview`. Direct links should work with the clean URL setting in `vercel.json`. Every entry in `routes` gets an HTML file and a sitemap entry. The build also emits a separate 404 page.

## Publish an update

Edit [src/content.ts](src/content.ts). Each story needs a unique URL slug, category, title, ISO date, lead image and an array of paragraphs. Optionally add a game slug, small thumbnail, trailer or source link. Use `storyPath` for internal links. The first three stories appear on the homepage and All news expands the index. An empty list keeps the Discord invitation.

The current Scary Trucker posts summarize [official Steam announcements](https://steamcommunity.com/games/5614750/announcements/). Each article links to the original. Check the date and source before publishing.

## Add a game

1. Put approved files in a new directory inside `public`. Put the press ZIP in `public/press`.
2. Add a typed `Game` in [src/content.ts](src/content.ts) and include it in `games`. Provide landscape artwork with the subject to the left, a separate transparent game logo, a social preview, an MP4, captions and at least one screenshot. Use short slugs with lowercase letters, digits and hyphens.
3. Turn off `showTeaser` at reveal if it no longer applies. The teaser uses only procedural geometry. Keep unreleased project data outside this public repository.
4. Verify the homepage, game and press pages, ZIP contents and store links. Push the tested changes to the production branch to deploy.

## Studio settings and media

- Edit `studio` and `socials` for contact topics, the public inbox and official profiles. Missing social links stay hidden. Contacts open an email draft with a topic. The site does not send or store submissions.
- The dog mark comes from the studio logo. The three illustrated worlds are standalone studio art. Use paired WebP files named after each world ID, with a smaller `-sm` version.
- The [Steam listing](https://store.steampowered.com/app/5614750/) and studio exports supply the Scary Trucker imagery, screenshots and trailer. The web trailer fades at the title before the old wishlist card. The press ZIP contains the original brand and game assets.
- [src/graphics.ts](src/graphics.ts) contains the WebGL 2 geometry, shaders and visibility controls. The static sculpture is a render of this mesh. The wind effect uses the Web Audio API and starts only on request. Fonts are bundled locally.
