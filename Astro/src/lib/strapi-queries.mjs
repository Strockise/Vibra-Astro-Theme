/**
 * Strapi REST queries used by the content collections (src/content.config.ts)
 * and by the snapshot script (scripts/strapi-snapshot.mjs). Plain JS so both can import it.
 *
 *  - services: by their `order` field (001, 002, …), as in the original template
 *  - projects: newest first
 *  - blogs:    newest date first; posts with the same date newest-created first
 */
export const QUERIES = {
  services: {
    'sort[0]': 'order:asc',
    'populate[image]': 'true',
    'populate[thumbnail]': 'true',
    'populate[icon]': 'true',
    'populate[iconHover]': 'true',
  },
  projects: {
    sort: 'createdAt:desc',
    'populate[image]': 'true',
  },
  blogs: {
    'sort[0]': 'date:desc',
    'sort[1]': 'createdAt:desc',
    'populate[image]': 'true',
  },
};

/** Fetches every entry of a collection type, following Strapi's pagination. */
export async function fetchCollection(baseUrl, endpoint, token) {
  const base = baseUrl.replace(/\/+$/, '');
  const results = [];
  let page = 1;
  let pageCount = 1;
  do {
    const params = new URLSearchParams({ ...QUERIES[endpoint], 'pagination[page]': String(page), 'pagination[pageSize]': '100' });
    const url = `${base}/api/${endpoint}?${params}`;
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) {
      const hint = res.status === 401 || res.status === 403 ? ' – check the Public role permissions or STRAPI_TOKEN.' : '';
      const error = new Error(`Strapi request failed: ${res.status} ${res.statusText} for ${url}${hint}`);
      error.httpStatus = res.status;
      throw error;
    }
    const json = await res.json();
    results.push(...json.data);
    pageCount = json.meta.pagination.pageCount;
    page++;
  } while (page <= pageCount);
  return results;
}
