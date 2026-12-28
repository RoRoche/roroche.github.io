import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, access, mkdir, realpath, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';
import { normalize, syncArticles } from './sync-articles.mjs';
import {
  createArticleRepository,
  createCliEnvironment,
  animatedGif,
  categorizedTags,
  markAsDraft,
  privateMetadata,
  publishedMetadata,
  writePost,
} from './fixtures/sync-articles.mjs';

for (const metadata of privateMetadata) {
  test(`keeps ${JSON.stringify(metadata)} private`, () => {
    // Arrange
    const slug = 'example';

    // Act
    const result = normalize(metadata, slug);

    // Assert
    assert.equal(result, null);
  });
}

test('publication requires a date', () => {
  // Arrange
  const metadata = { title: 'Title', description: 'Text', status: 'published' };

  // Act
  const act = () => normalize(metadata, 'example');

  // Assert
  assert.throws(act, /valid published_at/);
});

test('omits the update timestamp when it is missing or null', () => {
  for (const metadata of [
    publishedMetadata,
    { ...publishedMetadata, updated_at: null },
  ]) {
    const post = normalize(metadata, 'example');
    assert.equal(Object.hasOwn(post, 'updated'), false);
  }
});

test('accepts an update at publication and converts later updates to UTC', () => {
  const atPublication = new Date(publishedMetadata.published_at);
  for (const [updated_at, expected] of [
    [atPublication, atPublication.toISOString()],
    ['2026-10-28T02:30:00+02:00', '2026-10-28T00:30:00.000Z'],
  ]) {
    const post = normalize({ ...publishedMetadata, updated_at }, 'example');
    assert.equal(post.updated, expected);
  }
});

test('rejects invalid update dates, numeric timestamps and updates before publication', () => {
  const publication = Date.parse(publishedMetadata.published_at);
  for (const updated_at of [
    'invalid',
    new Date(NaN),
    publication + 1,
    new Date(publication - 1),
  ]) {
    assert.throws(
      () => normalize({ ...publishedMetadata, updated_at }, 'example'),
      /example: invalid updated_at/,
      String(updated_at),
    );
  }
});

test('publication requires a permanent slug', () => {
  // Arrange
  const metadata = publishedMetadata;

  // Act
  const act = () => normalize(metadata, '../escape');

  // Assert
  assert.throws(act, /slug/);
});

test('normalizes the category of a published article', () => {
  // Arrange
  const metadata = publishedMetadata;

  // Act
  const result = normalize(metadata, 'example');

  // Assert
  assert.equal(result.category, 'testing');
});

for (const [tags, expected] of categorizedTags) {
  test(`classifies ${tags.join(', ')} as ${expected}`, () => {
    // Arrange
    const metadata = { ...publishedMetadata, tags };

    // Act
    const result = normalize(metadata, 'example');

    // Assert
    assert.equal(result.category, expected);
    assert.deepEqual(result.tags, tags);
  });
}

test('preserves metadata and normalizes explicit categories and tags', () => {
  // Arrange
  const metadata = {
    ...publishedMetadata,
    category: 'LeAdErShIp',
    tags: [1, 'quality'],
  };

  // Act
  const result = normalize(metadata, 'example');

  // Assert
  assert.deepEqual(result, {
    title: 'Title',
    description: 'Text',
    date: '2026-10-27T00:00:00.000Z',
    tags: ['1', 'quality'],
    category: 'leadership',
    draft: false,
  });
});

for (const category of [
  'architecture',
  'testing',
  'devops',
  'leadership',
  'software-engineering',
  'ai',
]) {
  test(`accepts explicit category ${category}`, () => {
    // Arrange
    const metadata = { ...publishedMetadata, category };

    // Act
    const result = normalize(metadata, 'example');

    // Assert
    assert.equal(result.category, category);
  });
}

test('imports a software engineering article without reclassifying its tags', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await writePost(
    source,
    'quality',
    'Quality makes you faster.',
    'category: software-engineering\ntags: [Testing, Technical Leadership]\nimage: https://example.com/image.png\n',
  );

  // Act
  await syncArticles(source, target);

  // Assert
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/quality.md'), 'utf8'),
  );
  assert.equal(data.category, 'software-engineering');
  assert.deepEqual(data.tags, ['Testing', 'Technical Leadership']);
});

test('rejects unsupported category', () => {
  // Arrange
  const metadata = { ...publishedMetadata, category: 'unknown' };

  // Act
  const act = () => normalize(metadata, 'example');

  // Assert
  assert.throws(act, /unsupported category unknown/);
});

for (const key of ['title', 'description']) {
  test(`requires ${key}`, () => {
    // Arrange
    const metadata = { ...publishedMetadata, [key]: '' };

    // Act
    const act = () => normalize(metadata, 'example');

    // Assert
    assert.throws(act, /example: title and description are required/);
  });
}

test('allows an included draft without a publication date', () => {
  // Arrange
  const metadata = { title: 'Draft', description: 'Private', status: 'draft' };

  // Act
  const result = normalize(metadata, 'draft', { includeDrafts: true });

  // Assert
  assert.equal(result.draft, true);
  assert.equal(result.date, '1970-01-01T00:00:00.000Z');
  assert.deepEqual(result.tags, []);
});

test('defaults to private when neither status nor draft is specified', () => {
  // Arrange
  const metadata = { title: 'Unspecified', description: 'Private' };

  // Act
  const result = normalize(metadata, 'example');

  // Assert
  assert.equal(result, null);
});

test('explicitly public content without status uses date fallback', () => {
  // Arrange
  const metadata = {
    title: 'Title',
    description: 'Text',
    draft: false,
    date: '2025-01-01',
  };

  // Act
  const result = normalize(metadata, 'example');

  // Assert
  assert.equal(result.draft, false);
  assert.equal(result.date, '2025-01-01T00:00:00.000Z');
});

test('rejects invalid dates even for included drafts', () => {
  // Arrange
  const metadata = {
    title: 'Draft',
    description: 'Private',
    status: 'draft',
    date: 'invalid',
  };

  // Act
  const act = () => normalize(metadata, 'draft', { includeDrafts: true });

  // Assert
  assert.throws(act, /valid published_at or date/);
});

test('rejects an invalid publication date', () => {
  // Arrange
  const metadata = { ...publishedMetadata, published_at: 'invalid' };

  // Act
  const act = () => normalize(metadata, 'example');

  // Assert
  assert.throws(act, /valid published_at or date/);
});

for (const slug of ['hello!', 'hello-', '-hello', 'Hello', 'hello/world']) {
  test(`rejects invalid slug ${slug}`, () => {
    // Arrange
    const metadata = publishedMetadata;

    // Act
    const act = () => normalize(metadata, slug);

    // Assert
    assert.throws(act, /Invalid permanent slug/);
  });
}

test('imports source layout, assets and base-aware links', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t, {
    largeCover: true,
  });

  // Act
  const imported = await syncArticles(source, target, { base: '/website/' });

  // Assert
  const result = await readFile(
    join(target, 'src/content/articles/an-article.md'),
    'utf8',
  );
  const { data, content } = matter(result);
  assert.equal(imported, 1);
  assert.equal(data.title, 'A useful test');
  assert.equal(data.description, 'A description');
  assert.equal(data.category, 'testing');
  assert.equal(data.draft, false);
  assert.equal(data.image, '/article-covers/an-article.webp');
  assert.equal(
    data.source,
    'https://github.com/RoRoche/articles/blob/main/an-article/post.md',
  );
  assert.match(content, /Example/);
  assert.match(content, /External/);
  assert.match(result, /\/website\/article-assets\/an-article\/header.png/);
  assert.match(result, /https:\/\/example.com/);
  await access(join(target, 'public/article-assets/an-article/header.png'));
  const coverMetadata = await sharp(
    join(target, 'public/article-covers/an-article.webp'),
  ).metadata();
  assert.deepEqual(data.coverWidths, [400, 640, 800, 1200]);
  for (const width of data.coverWidths) {
    for (const format of ['webp', 'avif']) {
      if (format === 'webp' && width === 1200) continue;
      const variant = await sharp(
        join(target, `public/article-covers/an-article/${width}.${format}`),
      ).metadata();
      assert.equal(variant.width, width);
      assert.equal(variant.height, (width * 630) / 1200);
      assert.equal(variant.format, format === 'avif' ? 'heif' : 'webp');
    }
  }
  assert.equal(coverMetadata.format, 'webp');
  assert.ok(coverMetadata.width <= 1200);
  assert.ok(coverMetadata.height <= 630);
});

test('removes previously published content and cover when the article becomes a draft', async (t) => {
  // Arrange
  const { source, target, article } = await createArticleRepository(t, {
    largeCover: true,
  });
  await syncArticles(source, target, { base: '/website/' });
  await markAsDraft(article);
  const articlePath = join(target, 'src/content/articles/an-article.md');
  const coverPath = join(target, 'public/article-covers/an-article.webp');

  // Act
  const imported = await syncArticles(source, target);

  // Assert
  assert.equal(imported, 0);
  await assert.rejects(access(articlePath));
  await assert.rejects(access(coverPath));
  await assert.rejects(
    access(join(target, 'public/article-covers/an-article')),
  );
});

test('ignores hidden and dependency directories and files other than post.md', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  for (const directory of [
    '.hidden',
    'node_modules',
    'vendor',
    'sub/.hidden',
  ]) {
    await writePost(
      source,
      directory,
      'Must not be imported.',
      'image: https://example.com/image.png\n',
    );
  }
  await writeFile(join(source, 'an-article', 'other.md'), 'Not a post');
  await mkdir(join(source, 'empty'));

  // Act
  const imported = await syncArticles(source, target);

  // Assert
  assert.equal(imported, 1);
});

test('rejects duplicate slugs before replacing existing output', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await syncArticles(source, target);
  await writePost(
    source,
    'other',
    'Another post',
    'slug: an-article\nimage: https://example.com/image.png\n',
  );
  const output = join(target, 'src/content/articles/an-article.md');
  const original = await readFile(output, 'utf8');

  // Act
  const act = syncArticles(source, target);

  // Assert
  await assert.rejects(act, /Duplicate article slug: an-article/);
  assert.equal(await readFile(output, 'utf8'), original);
});

for (const image of [
  'https://example.com/image.png',
  'http://example.com/image.png',
  '//example.com/image.png',
]) {
  test(`preserves remote cover ${image}`, async (t) => {
    // Arrange
    const { source, target } = await createArticleRepository(t);
    await writePost(source, 'remote', 'Remote image', `image: ${image}\n`);

    // Act
    await syncArticles(source, target);

    // Assert
    const { data } = matter(
      await readFile(join(target, 'src/content/articles/remote.md'), 'utf8'),
    );
    assert.equal(data.image, image);
  });
}

test('rewrites local links and images while preserving external, root and fragment links', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await writePost(
    source,
    'links',
    '[local](./docs/guide.pdf "guide") ![image](./image.png) [root](/page) [fragment](#section) [mail](mailto:a@example.com) [external](https://example.com)',
    'image: https://example.com/cover.png\n',
  );

  // Act
  await syncArticles(source, target, { base: '/site/' });

  // Assert
  const { content } = matter(
    await readFile(join(target, 'src/content/articles/links.md'), 'utf8'),
  );
  assert.match(
    content,
    /\[local\]\(\/site\/article-assets\/links\/docs\/guide\.pdf "guide"\)/,
  );
  assert.match(
    content,
    /!\[image\]\(\/site\/article-assets\/links\/image\.png\)/,
  );
  assert.match(content, /\[root\]\(\/page\)/);
  assert.match(content, /\[fragment\]\(#section\)/);
  assert.match(content, /\[mail\]\(mailto:a@example\.com\)/);
  assert.match(content, /\[external\]\(https:\/\/example\.com\)/);
});

test('rejects asset paths outside the article directory', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await writePost(
    source,
    'bad',
    '[file](../outside.pdf)',
    'image: https://example.com/cover.png\n',
  );

  // Act
  const act = syncArticles(source, target);

  // Assert
  await assert.rejects(act, /bad: assets must stay in article directory/);
});

test('rejects cover paths outside the article directory', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await writePost(source, 'bad', 'Text', 'image: ../outside.png\n');

  // Act
  const act = syncArticles(source, target);

  // Assert
  await assert.rejects(act, /bad: image must stay in article directory/);
});

test('copies article assets without private files or source markdown', async (t) => {
  // Arrange
  const { source, target, article } = await createArticleRepository(t);
  await writeFile(join(article, '.private'), 'private');
  await mkdir(join(article, '.hidden'));
  await writeFile(join(article, '.hidden', 'secret.txt'), 'private');
  await writeFile(join(article, 'public.txt'), 'public');

  // Act
  await syncArticles(source, target);

  // Assert
  const assets = join(target, 'public/article-assets/an-article');
  assert.equal(await readFile(join(assets, 'public.txt'), 'utf8'), 'public');
  assert.equal(
    await readFile(join(target, 'src/content/articles/.gitkeep'), 'utf8'),
    '',
  );
  await assert.rejects(access(join(assets, '.private')));
  await assert.rejects(access(join(assets, '.hidden')));
  await assert.rejects(access(join(assets, 'post.md')));
});

test('does not enlarge small cover images', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  const article = await writePost(source, 'small', 'Text');
  await sharp({
    create: { width: 20, height: 10, channels: 3, background: '#ffffff' },
  })
    .png()
    .toFile(join(article, 'header.png'));

  // Act
  await syncArticles(source, target);

  // Assert
  const metadata = await sharp(
    join(target, 'public/article-covers/small.webp'),
  ).metadata();
  await assert.rejects(access(join(target, 'public/article-covers/small')));
  assert.equal(metadata.width, 20);
  assert.equal(metadata.height, 10);
});

test('preserves animated covers instead of converting them to still images', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  const article = await writePost(
    source,
    'animated',
    'Text',
    'image: animation.webp\n',
  );
  await sharp(animatedGif, { animated: true })
    .webp()
    .toFile(join(article, 'animation.webp'));

  // Act
  await syncArticles(source, target);

  // Assert
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/animated.md'), 'utf8'),
  );
  assert.equal(data.image, '/article-assets/animated/animation.webp');
  assert.equal(
    (await sharp(join(article, 'animation.webp')).metadata()).pages,
    2,
  );
  await assert.rejects(
    access(join(target, 'public/article-covers/animated.webp')),
  );
});

for (const [filename, format] of [
  ['cover.jpg', 'jpeg'],
  ['cover.tif', 'tiff'],
]) {
  test(`optimizes ${filename} covers`, async (t) => {
    // Arrange
    const { source, target } = await createArticleRepository(t);
    const article = await writePost(
      source,
      'photo',
      'Text',
      `image: ${filename}\n`,
    );
    await sharp({
      create: { width: 20, height: 10, channels: 3, background: '#ffffff' },
    })
      .toFormat(format)
      .toFile(join(article, filename));

    // Act
    await syncArticles(source, target);

    // Assert
    const { data } = matter(
      await readFile(join(target, 'src/content/articles/photo.md'), 'utf8'),
    );
    assert.equal(data.image, '/article-covers/photo.webp');
    assert.equal(
      (await sharp(join(target, 'public/article-covers/photo.webp')).metadata())
        .format,
      'webp',
    );
  });
}

test('does not treat an image extension in the middle of a filename as an image', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  const article = await writePost(
    source,
    'file',
    'Text',
    'image: cover.png.txt\n',
  );
  await writeFile(join(article, 'cover.png.txt'), 'not an image');

  // Act
  await syncArticles(source, target);

  // Assert
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/file.md'), 'utf8'),
  );
  assert.equal(data.image, '/article-assets/file/cover.png.txt');
});

test('preserves interior relative path segments in a local cover', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  const article = await writePost(
    source,
    'file',
    'Text',
    'image: assets/./cover.svg\n',
  );
  await mkdir(join(article, 'assets'));
  await writeFile(join(article, 'assets/cover.svg'), '<svg/>');

  // Act
  await syncArticles(source, target);

  // Assert
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/file.md'), 'utf8'),
  );
  assert.equal(data.image, '/article-assets/file/assets/./cover.svg');
});

test('rejects a local image containing an embedded URL', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  await writePost(
    source,
    'bad',
    'Text',
    'image: missing/https://example.com/image.png\n',
  );

  // Act
  const act = syncArticles(source, target);

  // Assert
  await assert.rejects(act, /ENOENT/);
});

test('uses a non-image cover as an unoptimized article asset', async (t) => {
  // Arrange
  const { source, target } = await createArticleRepository(t);
  const article = await writePost(
    source,
    'svg',
    'Text',
    'image: ./cover.svg\n',
  );
  await writeFile(join(article, 'cover.svg'), '<svg/>');

  // Act
  await syncArticles(source, target);

  // Assert
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/svg.md'), 'utf8'),
  );
  assert.equal(data.image, '/article-assets/svg/cover.svg');
  await assert.rejects(access(join(target, 'public/article-covers/svg.webp')));
});

test('CLI imports an explicit source and applies environment options', async (t) => {
  // Arrange
  const { source, target, article, env, log } = await createCliEnvironment(t);
  await writeFile(
    join(article, 'post.md'),
    '---\ntitle: Draft\ndescription: Private\nstatus: draft\n---\nPrivate',
  );
  const script = resolve('scripts/sync-articles.mjs');
  env.INCLUDE_DRAFTS = 'true';
  env.BASE_PATH = '/preview/';

  // Act
  const result = spawnSync(process.execPath, [script, source], {
    cwd: target,
    env,
    encoding: 'utf8',
  });

  // Assert
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /Imported 1 article\(s\); skipped 0 unpublished article\(s\)/,
  );
  const { data } = matter(
    await readFile(join(target, 'src/content/articles/an-article.md'), 'utf8'),
  );
  assert.equal(data.draft, true);
  await assert.rejects(access(log));
});

test('CLI clones the default source and uses the configured base path', async (t) => {
  // Arrange
  const { target, env, log } = await createCliEnvironment(t);
  const script = resolve('scripts/sync-articles.mjs');
  env.BASE_PATH = '/preview/';

  // Act
  const result = spawnSync(process.execPath, [script], {
    cwd: target,
    env,
    encoding: 'utf8',
  });

  // Assert
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Fake clone completed/);
  const args = JSON.parse(await readFile(log, 'utf8'));
  assert.deepEqual(args.slice(0, 3), [
    'clone',
    '--depth=1',
    'https://github.com/RoRoche/articles.git',
  ]);
  assert.equal(args[3], join(await realpath(target), '.external/articles'));
  const article = await readFile(
    join(target, 'src/content/articles/an-article.md'),
    'utf8',
  );
  assert.match(article, /\/preview\/article-assets\/an-article\/header.png/);
});

test('CLI excludes drafts by default', async (t) => {
  // Arrange
  const { source, target, article, env } = await createCliEnvironment(t);
  await markAsDraft(article);
  const script = resolve('scripts/sync-articles.mjs');

  // Act
  const result = spawnSync(process.execPath, [script, source], {
    cwd: target,
    env,
    encoding: 'utf8',
  });

  // Assert
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /Imported 0 article\(s\); skipped 1 unpublished article\(s\)/,
  );
  await assert.rejects(
    access(join(target, 'src/content/articles/an-article.md')),
  );
});
