# Vibra CMS (Strapi 5)

The headless CMS behind the Vibra Astro theme. It defines three collection types and ships the demo content.

| Type | API | Used for |
| :-- | :-- | :-- |
| Service | `/api/services` | Service lists (Home, Home Two, Service) and `/service/[slug]` |
| Project | `/api/projects` | Cause cards (Causes) and `/projects/[slug]` |
| Blog | `/api/blogs` | Blog cards (Home, Home Two, Blog, blog posts) and `/blogs/[slug]` |

Schemas: `src/api/*/content-types/*/schema.json`. All three use Draft & Publish; only published entries reach the site.

### Fields

- **Service:** `title`, `slug`, `order` (list position, shown as 001, 002, …), `summary`, `image` (list image and service page image), `thumbnail` (Home Two card), `icon` and `iconHover` (Home Two card icon and its hover state), `content` (Blocks)
- **Project:** `title`, `slug`, `summary`, `image`, `raised` (e.g. `$12,000`), `goal` (e.g. `$20,000`), `progress` (percent, 0–100), `content` (Blocks)
- **Blog:** `title`, `slug`, `summary`, `image`, `date`, `readingTime` (e.g. `5min read`), `content` (Blocks)

## Setup

Requires Node.js 22+.

```sh
cp .env.example .env   # then replace every "tobemodified" value with a unique secret
npm install
npm run seed           # demo content from data/seed.json + data/uploads (skips if content exists)
npm run develop        # admin at http://localhost:1337/admin
```

`npm run seed -- --force` deletes the services, projects and blogs and reseeds them. The seed also gives the **Public** role `find`/`findOne` on the three types, so the Astro site can read published content without a token. To use a token instead, remove those permissions, create a read-only API token (Settings → API Tokens), and set `STRAPI_TOKEN` in the Astro project.

`data/seed.json` was generated from the original CMS export; rich text was converted to Strapi Blocks. SVG uploads are allowed (`config/plugins.ts`) because the service icons are SVG files.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled in `config/server.ts` (`mcp.enabled`; set `MCP_ENABLED=false` to turn it off). It serves `POST /mcp` (Streamable HTTP), so AI clients can list, create, update, publish and unpublish services, projects and blogs, and manage Media Library assets.

1. Start Strapi, sign in as an admin and create an **Admin token** with only the permissions the client needs.
2. Connect the client, for example Claude Code:

   ```sh
   claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
   ```

Per the Strapi docs, the MCP server cannot upload new media files: upload them in the Media Library first, then reference them. Content-type schemas are changed in the Content-Type Builder or the schema files.

## Deploying

Use Strapi Cloud or any Node host. For production, switch `DATABASE_CLIENT` to Postgres or MySQL and use a cloud upload provider (S3, Cloudinary, …). Then set `STRAPI_URL` in the Astro project to the public Strapi URL, and add a webhook (Settings → Webhooks) that triggers a rebuild of the site on publish.
