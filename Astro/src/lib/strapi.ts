/**
 * Strapi 5 REST client used by the content collections (src/content.config.ts).
 * Data is fetched once at build time (and on dev-server start / content sync).
 */
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { STRAPI_URL, STRAPI_TOKEN, STRAPI_DOWNLOAD_MEDIA } from 'astro:env/server';
import { fetchCollection, QUERIES } from './strapi-queries.mjs';

export type Endpoint = keyof typeof QUERIES;

export interface StrapiMedia {
  url: string;
  name?: string;
  alternativeText?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Record<string, { url: string; width: number; height: number }> | null;
}

export interface Img {
  src: string;
  srcset?: string;
  alt: string;
}

const base = STRAPI_URL.replace(/\/+$/, '');
const SNAPSHOT = path.join(process.cwd(), 'src', 'data', 'strapi-snapshot.json');
let usingSnapshot = false;

/**
 * Loads every entry of a Strapi collection. If Strapi cannot be reached and a snapshot exists
 * (created with `npm run strapi:snapshot`), the snapshot is used instead so the site still builds.
 */
export async function loadCollection<T>(endpoint: Endpoint): Promise<T[]> {
  try {
    return (await fetchCollection(base, endpoint, STRAPI_TOKEN)) as T[];
  } catch (error) {
    const unreachable = !(error as { httpStatus?: number }).httpStatus;
    if (unreachable && existsSync(SNAPSHOT)) {
      if (!usingSnapshot) console.warn(`[strapi] ${base} is not reachable – using src/data/strapi-snapshot.json`);
      usingSnapshot = true;
      return JSON.parse(readFileSync(SNAPSHOT, 'utf8'))[endpoint] as T[];
    }
    if (unreachable) throw new Error(`Could not reach Strapi at ${base}. Is it running? (cd Strapi && npm run develop)`, { cause: error });
    throw error;
  }
}

/** Media queued for download into public/uploads (see STRAPI_DOWNLOAD_MEDIA). */
const pending = new Map<string, string>();

/**
 * Resolves a Strapi media URL. With STRAPI_DOWNLOAD_MEDIA=true (default) the file is copied into
 * public/uploads at build time, so the built site does not depend on Strapi being online.
 * Strapi's local upload provider returns relative URLs; cloud providers return absolute ones.
 */
export function mediaUrl(url: string) {
  const absolute = /^https?:\/\//.test(url) ? url : `${base}${url}`;
  if (!STRAPI_DOWNLOAD_MEDIA && !usingSnapshot) return absolute;
  const local = `/uploads/${decodeURIComponent(new URL(absolute).pathname.split('/').pop()!)}`;
  pending.set(local, absolute);
  return local;
}

/** Downloads every media file queued by mediaUrl() (skips files that already exist). */
export async function downloadMedia() {
  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  const jobs = [...pending].map(async ([local, remote]) => {
    const file = path.join(dir, path.basename(local));
    if (existsSync(file)) return;
    if (usingSnapshot) throw new Error(`Missing ${local} – run \`npm run strapi:snapshot\` while Strapi is running.`);
    const res = await fetch(remote);
    if (!res.ok) throw new Error(`Could not download ${remote}: ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  });
  pending.clear();
  await Promise.all(jobs);
}

/** Image blocks inside rich text carry their own media URL: resolve it like any other media. */
export function resolveBlockImages(blocks: unknown[] | null | undefined): unknown[] {
  return (blocks ?? []).map((block) => {
    const b = block as { type?: string; image?: { url: string }; children?: unknown[] };
    if (b.type === 'image' && b.image) return { ...b, image: { ...b.image, url: mediaUrl(b.image.url) } };
    return b.children ? { ...b, children: resolveBlockImages(b.children) } : b;
  });
}

/** Turns a Strapi media object into src + a responsive srcset built from Strapi's generated formats. */
export function toImg(media: StrapiMedia | null | undefined, fallbackAlt = ''): Img | null {
  if (!media) return null;
  const candidates = Object.values(media.formats ?? {})
    .filter((f) => f && f.width)
    .map((f) => ({ url: f.url, width: f.width }));
  if (media.width) candidates.push({ url: media.url, width: media.width });
  candidates.sort((a, b) => a.width - b.width);
  return {
    src: mediaUrl(media.url),
    srcset: candidates.length > 1 ? candidates.map((c) => `${mediaUrl(c.url)} ${c.width}w`).join(', ') : undefined,
    alt: media.alternativeText || fallbackAlt,
  };
}
