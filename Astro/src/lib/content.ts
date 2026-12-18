import { getCollection, type CollectionEntry } from 'astro:content';

export type ServiceEntry = CollectionEntry<'services'>['data'];
export type ProjectEntry = CollectionEntry<'projects'>['data'];
export type BlogEntry = CollectionEntry<'blogs'>['data'];

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

/** Services in their `order` (001, 002, …). */
export async function getServices(): Promise<ServiceEntry[]> {
  return (await getCollection('services')).map((e) => e.data).sort(byOrder);
}

/** Projects (causes), newest first. */
export async function getProjects(): Promise<ProjectEntry[]> {
  return (await getCollection('projects')).map((e) => e.data).sort(byOrder);
}

/** Blog posts, newest first. */
export async function getBlogs(): Promise<BlogEntry[]> {
  return (await getCollection('blogs')).map((e) => e.data).sort(byOrder);
}

/** "2026-02-27" → "February 27, 2026" (the template's date format). */
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
