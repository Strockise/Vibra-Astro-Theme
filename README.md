# Vibra — Astro + Strapi disaster relief & nonprofit theme

A disaster relief and nonprofit theme for **Astro 7**, with services, causes and blog posts managed in **Strapi 5**.

**Live demo:** https://vibra-astro-theme.vercel.app · **Repository:** https://github.com/Strockise/Vibra-Astro-Theme

| Folder | What it is |
| :-- | :-- |
| [`Astro/`](Astro) | The Astro theme (pages, components, styles). See [Astro/README.md](Astro/README.md). |
| [`Strapi/`](Strapi) | The Strapi CMS with the three content types and demo content. See [Strapi/README.md](Strapi/README.md). |

## Quick start

Requires Node.js 22.12+.

```sh
# 1. CMS
cd Strapi
cp .env.example .env      # then replace the "tobemodified" secrets
npm install
npm run seed              # demo services, projects, blogs and images
npm run develop           # http://localhost:1337/admin

# 2. Site (in a second terminal)
cd Astro
cp .env.example .env
npm install
npm run dev               # http://localhost:4321
```

## Features

- Two home layouts, About, Service, Causes, Donation, Blog, Contact, Style guide, Licenses, Changelog, 401 and 404 pages
- Service, cause and blog pages generated from Strapi
- Strapi Blocks rich text, responsive images, SEO and Open Graph tags
- Scroll and page-load animations, sliders, dropdowns, mobile menu, contact and donation forms
- Fully static output: Strapi media is copied into the build, so any static host works
- Strapi MCP server enabled for AI-assisted content editing
