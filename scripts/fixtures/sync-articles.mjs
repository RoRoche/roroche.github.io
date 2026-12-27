import {
  chmod,
  copyFile,
  mkdir,
  mkdtemp,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import sharp from 'sharp';

export const publishedMetadata = {
  title: 'Title',
  description: 'Text',
  status: 'published',
  published_at: '2026-10-27',
  tags: ['mutation-testing'],
};

export const privateMetadata = [
  { status: 'draft' },
  { status: 'published', draft: true },
  { status: 'draft', draft: false },
];

export const categorizedTags = [
  [['architecture', 'leadership'], 'leadership'],
  [['architecture', 'management'], 'leadership'],
  [['mentoring'], 'leadership'],
  [['architecture', 'quality'], 'testing'],
  [['hamcrest'], 'testing'],
  [['architecture', 'devops'], 'devops'],
  [['ci-cd'], 'devops'],
  [['automation'], 'devops'],
  [['delivery'], 'devops'],
  [['java'], 'architecture'],
];

export const animatedGif = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAAh+QQBAAAAACwAAAAAAQABAAACAUwAOw==',
  'base64',
);

export async function createArticleRepository(t, { largeCover = false } = {}) {
  const temp = await mkdtemp(join(tmpdir(), 'articles-test-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const source = join(temp, '.external/source');
  const target = join(temp, 'site');
  const article = join(source, 'an-article');
  await mkdir(article, { recursive: true });
  await sharp({
    create: {
      width: largeCover ? 1600 : 160,
      height: largeCover ? 900 : 90,
      channels: 3,
      background: '#ffffff',
    },
  })
    .png()
    .toFile(join(article, 'header.png'));
  await writeFile(
    join(article, 'post.md'),
    '---\ntitle: A useful test\ndescription: A description\nstatus: published\npublished_at: 2026-10-27\ntags: [testing]\n---\n![Example](header.png)\n[External](https://example.com)',
  );
  return { source, target, article };
}

export async function markAsDraft(article) {
  await writeFile(join(article, 'post.md'), '---\nstatus: draft\n---\nPrivate');
}

export async function writePost(source, directory, body, metadata = '') {
  const article = join(source, directory);
  await mkdir(article, { recursive: true });
  await writeFile(
    join(article, 'post.md'),
    `---\ntitle: Test\ndescription: Test description\nstatus: published\npublished_at: 2026-10-27\n${metadata}---\n${body}`,
  );
  return article;
}

export async function createCliEnvironment(t) {
  const repository = await createArticleRepository(t);
  const bin = join(repository.target, 'bin');
  await mkdir(bin, { recursive: true });
  const git = join(bin, 'git');
  await copyFile(resolve('scripts/fixtures/fake-git.mjs'), git);
  await chmod(git, 0o755);
  const log = join(repository.target, 'git-log.json');
  const env = {
    ...process.env,
    PATH: `${bin}${delimiter}${process.env.PATH}`,
    FAKE_GIT_LOG: log,
    FAKE_GIT_SOURCE: repository.source,
  };
  delete env.BASE_PATH;
  delete env.INCLUDE_DRAFTS;
  return { ...repository, env, log };
}
