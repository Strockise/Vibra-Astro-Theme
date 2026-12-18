# Vibra – Disaster Relief & Nonprofit Astro Theme

Vibra is a disaster relief and nonprofit theme for **Astro 7**. Services, causes (projects) and blog posts are managed in **Strapi 5** (see [`../Strapi`](../Strapi)).

**Live demo:** https://vibra-astro-theme.vercel.app · **Repository:** https://github.com/Strockise/Vibra-Astro-Theme

## Pages

| Route | Page |
| :-- | :-- |
| `/`, `/home-two` | Two home page layouts |
| `/about-us`, `/contact`, `/donation` | About, Contact (form), Donation (form) |
| `/service`, `/service/[slug]` | Service list + service pages (Strapi) |
| `/causes`, `/projects/[slug]` | Causes with funding progress + cause pages (Strapi) |
| `/blog`, `/blogs/[slug]` | Blog grid + article pages with more posts (Strapi) |
| `/utilities/style-guide`, `/utilities/license`, `/utilities/changelog` | Utility pages |
| `/401`, `/404` | Protected-page and not-found pages |

## Quick start

Requires Node.js 22.12+ and a running Strapi (see [`../Strapi/README.md`](../Strapi/README.md)).

```sh
cp .env.example .env   # set STRAPI_URL if Strapi is not on http://localhost:1337
npm install
npm run dev            # http://localhost:4321
```

| Command | Action |
| :-- | :-- |
| `npm run dev` | Dev server |
| `npm run build` | Static build to `dist/` |
| `npm run preview` | Preview the build |
| `npm run strapi:snapshot` | Save Strapi content + media into the repo (see below) |
| `npm run check:fingerprints` | Verify the build is detected as Astro only |

## Environment variables

| Variable | Default | Purpose |
| :-- | :-- | :-- |
| `STRAPI_URL` | `http://localhost:1337` | Strapi base URL |
| `STRAPI_TOKEN` | – | Optional read-only API token. Not needed when the Public role can read the content (the Strapi seed sets this up) |
| `STRAPI_DOWNLOAD_MEDIA` | `true` | Copy Strapi media into `public/uploads` at build time so the built site never loads images from Strapi |
| `SITE_URL` | `https://example.com` | Production URL for canonical and Open Graph URLs |

No secrets are stored in the code. Keep `.env` out of version control.

## How content flows

- `src/content.config.ts` defines three collections – `services`, `projects`, `blogs` – loaded from the Strapi REST API at build time (queries in `src/lib/strapi-queries.mjs`).
- Services are listed by their `order` field (shown as 001, 002, …). Causes are newest first. Blog posts are sorted by `date`, newest first; Home and Home Two show the three newest, a blog post shows the three newest other posts.
- The header and footer "details" links open the first entry of each collection.
- Rich text is Strapi **Blocks**, rendered by `src/lib/blocks.ts` into the template's rich-text containers.
- Media: `toImg()` in `src/lib/strapi.ts` builds `src`/`srcset` from Strapi's generated image formats.

### Building without Strapi

The site always reads Strapi first. If Strapi cannot be reached at build time and `src/data/strapi-snapshot.json` exists, the build uses that snapshot (with a warning) and the media in `public/uploads`. Refresh both after editing content:

```sh
npm run strapi:snapshot   # Strapi must be running
```

For a production site, host Strapi (Strapi Cloud or any Node host), set `STRAPI_URL`, and trigger a rebuild from a Strapi webhook when content is published.

## Project structure

```text
src/
├── components/
│   ├── Navbar.astro, Footer.astro, SeoMeta.astro
│   ├── cards/                    ServiceItem, ServiceCard, ProjectCard, BlogCard, BlogGridCard
│   └── sections/<page>/*.astro   one component per page section (shared/ = used on several pages)
├── config/config.json            site title, SEO defaults, form endpoint
├── content.config.ts             Strapi-backed collections
├── layouts/BaseLayout.astro      <head>, header, footer and scripts
├── lib/                          Strapi client, collection helpers, Blocks renderer, link helpers
├── pages/                        routes (see table above)
└── styles/                       theme CSS, bundled into /_astro/*.css
public/
├── images/                       theme images
├── js/                           interactions runtime, jQuery, form handler
└── uploads/                      Strapi media (generated)
```

## Customising

- **Site name, SEO defaults:** `src/config/config.json`. Page titles and descriptions are set on each page in `src/pages`.
- **Navigation:** `src/components/Navbar.astro` and `src/components/Footer.astro`.
- **Forms:** the contact, donation and password forms post to `forms.endpoint` in `config.json`, e.g. a Formspree, Basin or Getform URL. Left empty, forms show their success message without sending (demo mode).
- **Styles:** `src/styles/vibra.css` holds the theme styles (colours, fonts, spacing); `base.css` and `normalize.css` are the base layer.
- **Animations:** scroll and page-load animations, the mobile menu, dropdowns and sliders are driven by `public/js/interactions.js`. Elements keep their `data-w-id`/`w-*` attributes and classes because the animations target them: keep them when editing markup.
