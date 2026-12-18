'use strict';

/**
 * Seeds Strapi with the Vibra demo content (data/seed.json + data/uploads/*).
 *
 *   npm run seed            # only seeds an empty database
 *   npm run seed -- --force # deletes existing services/projects/blogs first
 *
 * seed.json lists entries in display order. They are created in reverse, so the theme's
 * newest-first ordering (createdAt:desc) reproduces the original lists.
 * It also grants the Public role read access (find/findOne) to the three content types.
 */
const fs = require('node:fs');
const path = require('node:path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const DATA_DIR = path.join(__dirname, '..', 'data');
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml' };

const UIDS = {
  service: 'api::service.service',
  project: 'api::project.project',
  blog: 'api::blog.blog',
};

async function uploadImage(strapi, fileName, alt) {
  if (!fileName) return null;
  const existing = await strapi.query('plugin::upload.file').findOne({ where: { name: fileName } });
  if (existing) return existing.id;
  const filepath = path.join(DATA_DIR, 'uploads', fileName);
  const ext = fileName.split('.').pop().toLowerCase();
  const [file] = await strapi
    .plugin('upload')
    .service('upload')
    .upload({
      files: { filepath, originalFilename: fileName, mimetype: MIME[ext], size: fs.statSync(filepath).size },
      data: { fileInfo: { name: fileName, alternativeText: alt, caption: alt } },
    });
  return file.id;
}

async function setPublicPermissions(strapi) {
  const role = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
  for (const uid of Object.values(UIDS)) {
    for (const action of ['find', 'findOne']) {
      const name = `${uid}.${action}`;
      const exists = await strapi.query('plugin::users-permissions.permission').findOne({ where: { action: name, role: role.id } });
      if (!exists) await strapi.query('plugin::users-permissions.permission').create({ data: { action: name, role: role.id } });
    }
  }
}

async function seed(strapi, { force }) {
  const counts = await Promise.all(Object.values(UIDS).map((uid) => strapi.documents(uid).count({})));
  const total = counts.reduce((a, b) => a + b, 0);
  if (total > 0 && !force) {
    console.log(`Database already has ${total} entries – skipping (use --force to reseed).`);
    return;
  }
  if (force) {
    for (const uid of Object.values(UIDS)) await strapi.db.query(uid).deleteMany({});
  }

  const { services, projects, blogs } = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'seed.json'), 'utf8'));
  const create = (uid, data) => strapi.documents(uid).create({ data, status: 'published' });

  for (const { image, thumbnail, icon, iconHover, ...s } of [...services].reverse()) {
    await create(UIDS.service, {
      ...s,
      image: await uploadImage(strapi, image, s.title),
      thumbnail: await uploadImage(strapi, thumbnail, s.title),
      icon: await uploadImage(strapi, icon, ''),
      iconHover: await uploadImage(strapi, iconHover, ''),
    });
  }
  console.log(`✓ ${services.length} services`);

  for (const { image, ...p } of [...projects].reverse()) {
    await create(UIDS.project, { ...p, image: await uploadImage(strapi, image, p.title) });
  }
  console.log(`✓ ${projects.length} projects`);

  for (const { image, ...b } of [...blogs].reverse()) {
    await create(UIDS.blog, { ...b, image: await uploadImage(strapi, image, b.title) });
  }
  console.log(`✓ ${blogs.length} blogs`);
}

async function main() {
  const force = process.argv.includes('--force');
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';
  try {
    await seed(app, { force });
    await setPublicPermissions(app);
    console.log('✓ Public role can read services, projects and blogs');
  } finally {
    await app.destroy();
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
