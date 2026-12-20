# Two Players Game — Volume 2 (50 New Games)

**Publisher:** Gamerkie Present  
**Main portal:** https://gamerkie.com  
**Game hosting domain:** https://play.gamerkie.com  
**Support:** support@gamerkie.com

A responsive Next.js App Router gaming portal with 50 original game entries, static game detail pages, local two-player controls, Smart AI difficulty settings, procedural Three.js arenas for 15 3D spotlights, and Canvas arenas for the other 35 games.

## Features

- 50 dedicated game URLs generated at build time using `generateStaticParams()`.
- Static export using `output: 'export'` and trailing-slash routes.
- Same-device controls: Player 1 uses **WASD + Space**; Player 2 uses **Arrow Keys + Enter**. Touch players use separate control pads.
- Smart AI mode with Easy, Medium and Hard presets.
- 15 Three.js arena experiences with procedural canvas textures, PBR-style standard materials, PCF soft shadows, ACES filmic tone mapping and studio lighting.
- 35 high-DPI Canvas arena experiences with a capped device-pixel ratio, clamped animation delta and a reusable particle pool.
- Lightweight Web Audio API sound synthesis; no external sound files.
- Three.js scene resources are disposed when a game component exits or changes.
- Local browser storage for selected preferences and match statistics.
- Individual game metadata, VideoGame and FAQPage JSON-LD, original descriptions, controls, tips, FAQs and related game links.
- About, Contact, Privacy Policy and Terms pages; `robots.txt`, `sitemap.xml` and a `CNAME` file.
- Clearly labelled advertising placeholders on the homepage and game articles only. There are no ads inside the fullscreen arena.

## Local development

Requirements: Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build and verification

```bash
npm test
npm run verify
npm run build
```

The static site is written to `out/`. Preview the exported files with any static file server, for example:

```bash
npx serve out
```

Do not use `next start` to preview an exported static site; `next start` is for a server build.

## GitHub Pages deployment

1. Create a GitHub repository and upload the complete project contents.
2. Push the project to the `main` branch.
3. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
4. The workflow at `.github/workflows/deploy.yml` installs dependencies, runs tests, builds the export and deploys the `out/` folder.
5. In the repository's Pages settings, set the custom domain to `play.gamerkie.com`. The included `public/CNAME` file is copied into the export.
6. At your DNS provider, create the required CNAME record for `play` pointing to the GitHub Pages hostname for your repository owner. Configure HTTPS after GitHub verifies the domain.

The workflow builds with the repository's GitHub Pages project path, so the site works at `https://<owner>.github.io/<repository>/` even before a custom domain is configured. To use `https://play.gamerkie.com/`, set that custom domain in **Settings → Pages** and point its DNS records to GitHub Pages; the Pages site must report the custom domain as active.

## Main portal and canonical URLs

The game host is configured as `https://play.gamerkie.com`. The main publisher portal is linked as `https://gamerkie.com`. The sitemap includes both homepages and all 50 game URLs on the play domain.

## Advertising setup

The project contains labelled display placeholders on the homepage and between game-article sections. It deliberately does not invent a publisher ID or ad-slot ID. To activate advertising, add the publisher-approved AdSense script and real display slot identifiers after the account has been approved and the correct consent configuration is in place. Keep ads out of the fullscreen game overlay, touch controls and interactive play area.

## Game engine notes

The 15 3D entries share a reusable Three.js arena foundation with game-specific stage dressing, generated surface textures and interactive object movement. The 35 Canvas entries share a high-DPI animation framework with mechanic-specific layouts and interactions. They are playable prototypes with score, movement and action loops; they are not claimed to be professional-grade simulations of every real-world sport or tabletop rule set. Review and tune game-specific mechanics and device performance before a public production launch.

## Privacy and storage

The game uses localStorage for preferences and basic per-game match statistics. Users can clear these values through their browser's site-data controls. No user account or remote game backend is included. Advertising, analytics and consent integrations depend on the publisher's deployment configuration and must be disclosed accurately when enabled.

## Project structure

```text
app/
  page.tsx                 Homepage
  games/[slug]/page.tsx    50 statically generated game articles
  about/                   Publisher information
  contact/                 Support contact
  privacy-policy/          Privacy and storage disclosure
  terms/                   Terms of use
components/
  HomeHub.tsx              Search, filters, game grid and hub guide
  GameLauncher.tsx         Fullscreen launcher and arena HUD
  CanvasGame.tsx            2D canvas arena
  ThreeGame.tsx             Procedural 3D arena
lib/games.ts                50-game catalog and SEO description helpers
public/                     Robots, sitemap and CNAME
.github/workflows/          Static GitHub Pages workflow
tests/                      Catalog and SEO tests
```

## Publisher

**Gamerkie Present**  
https://gamerkie.com  
https://play.gamerkie.com  
support@gamerkie.com
