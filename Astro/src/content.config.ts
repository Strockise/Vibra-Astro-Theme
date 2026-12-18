import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { downloadMedia, loadCollection, resolveBlockImages, toImg, type StrapiMedia } from './lib/strapi';

/*
 * The three CMS collections, all served by Strapi (see ../Strapi):
 *  - services → service lists (Home, Home Two, Service) + /service/[slug]
 *  - projects → cause cards (Causes) + /projects/[slug]
 *  - blogs    → blog cards (Home, Home Two, Blog, Blog details) + /blogs/[slug]
 * Entries are keyed by slug. `order` keeps the order Strapi returned them in (see src/lib/strapi-queries.mjs).
 */

const img = z.object({ src: z.string(), srcset: z.string().optional(), alt: z.string() });
// Strapi "blocks" rich text – rendered by src/lib/blocks.ts
const blocks = z.array(z.any());

interface StrapiEntry {
  slug: string;
  title: string;
  summary: string | null;
  image: StrapiMedia | null;
  content: unknown[] | null;
}
interface StrapiService extends StrapiEntry {
  order: number;
  thumbnail: StrapiMedia | null;
  icon: StrapiMedia | null;
  iconHover: StrapiMedia | null;
}
interface StrapiProject extends StrapiEntry {
  raised: string | null;
  goal: string | null;
  progress: number | null;
}
interface StrapiBlog extends StrapiEntry {
  date: string;
  readingTime: string | null;
}

const services = defineCollection({
  loader: async () => {
    const data = await loadCollection<StrapiService>('services');
    const entries = data.map((s, order) => ({
      id: s.slug,
      order,
      slug: s.slug,
      title: s.title,
      // shown as 001, 002, … like the original template
      number: String(s.order).padStart(3, '0'),
      summary: s.summary ?? '',
      image: toImg(s.image, s.title),
      thumbnail: toImg(s.thumbnail, s.title),
      icon: toImg(s.icon, ''),
      iconHover: toImg(s.iconHover, ''),
      content: resolveBlockImages(s.content),
    }));
    await downloadMedia();
    return entries;
  },
  schema: z.object({
    order: z.number(),
    slug: z.string(),
    title: z.string(),
    number: z.string(),
    summary: z.string(),
    image: img.nullable(),
    thumbnail: img.nullable(),
    icon: img.nullable(),
    iconHover: img.nullable(),
    content: blocks,
  }),
});

const projects = defineCollection({
  loader: async () => {
    const data = await loadCollection<StrapiProject>('projects');
    const entries = data.map((p, order) => ({
      id: p.slug,
      order,
      slug: p.slug,
      title: p.title,
      summary: p.summary ?? '',
      image: toImg(p.image, p.title),
      raised: p.raised ?? '',
      goal: p.goal ?? '',
      progress: p.progress ?? 0,
      content: resolveBlockImages(p.content),
    }));
    await downloadMedia();
    return entries;
  },
  schema: z.object({
    order: z.number(),
    slug: z.string(),
    title: z.string(),
    summary: z.string(),
    image: img.nullable(),
    raised: z.string(),
    goal: z.string(),
    progress: z.number(),
    content: blocks,
  }),
});

const blogs = defineCollection({
  loader: async () => {
    const data = await loadCollection<StrapiBlog>('blogs');
    const entries = data.map((b, order) => ({
      id: b.slug,
      order,
      slug: b.slug,
      title: b.title,
      summary: b.summary ?? '',
      image: toImg(b.image, b.title),
      date: b.date,
      readingTime: b.readingTime ?? '',
      content: resolveBlockImages(b.content),
    }));
    await downloadMedia();
    return entries;
  },
  schema: z.object({
    order: z.number(),
    slug: z.string(),
    title: z.string(),
    summary: z.string(),
    image: img.nullable(),
    date: z.string(),
    readingTime: z.string(),
    content: blocks,
  }),
});

export const collections = { services, projects, blogs };
