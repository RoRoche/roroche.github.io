import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readDecks } from './sync-talks.mjs';
import { bios } from '../src/data/speaker.ts';

test('Slidev import keeps bilingual abstracts and ignores private notes and excluded directories', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'slidev-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function deck(id, duration) {
    const path = join(root, id);
    mkdirSync(path);
    writeFileSync(
      join(path, 'slides.md'),
      '---\nduration: ' + duration + 'min\n---\nPrivate notes',
    );
    writeFileSync(join(path, 'abstract-en.md'), '# Demo\n\nAn example.');
    writeFileSync(join(path, 'abstract-fr.md'), '# Démo\n\n**Un exemple.**');
  }
  for (const id of ['common', 'wishlist', 'whishlist']) deck(id, 60);
  assert.throws(() => readDecks(root), /No Slidev/);
  deck('lightning', 15);
  deck('conference', 45);
  const decks = readDecks(root);
  assert.deepEqual(
    decks.map((d) => d.id),
    ['conference', 'lightning'],
  );
  assert.deepEqual(decks[0], {
    id: 'conference',
    en: { title: 'Demo', abstract: ['An example.'] },
    fr: { title: 'Démo', abstract: ['Un exemple.'] },
    minutes: 45,
  });
  const release = 'nobody-should-release-from-their-laptop';
  deck(release, 45);
  writeFileSync(
    join(root, release, 'abstract-en.md'),
    '# Demo 🚀\n\nAn example.',
  );
  const talk = readDecks(root).find((d) => d.id === release);
  assert.equal(talk.en.title, 'Demo 🚀');
  assert.equal(talk.fr.title, 'Démo 🚀');
  const quality = 'why-quality-makes-you-faster';
  deck(quality, 45);
  writeFileSync(
    join(root, quality, 'slides.md'),
    '---\nduration: 45min\ntitle: When Quality Makes You Faster\n---',
  );
  writeFileSync(
    join(root, quality, 'abstract-en.md'),
    '# Why Quality Makes You Faster 🚀\n\nAn example.',
  );
  writeFileSync(
    join(root, quality, 'abstract-fr.md'),
    '# Why Quality Makes You Faster ⚡\n\nUn exemple.',
  );
  const session = readDecks(root).find((d) => d.id === quality);
  for (const lang of ['en', 'fr'])
    assert.equal(session[lang].title, 'Why quality makes you faster ⚡');
  deck('mutation-testing', 15);
  const mutation = readDecks(root).find((d) => d.id === 'mutation-testing');
  assert.equal(mutation.en.title, 'Your tests are lying to you 🧬');
  deck('workshop', 120);
  assert.throws(() => readDecks(root), /workshop/);
});
test('organizers can use the requested bio lengths', () => {
  assert.deepEqual(
    bios.en.slice(0, 2).map((b) => b.text.split(/\s+/).length),
    [50, 150],
  );
  assert.deepEqual(
    bios.fr.slice(0, 2).map((b) => b.text.split(/\s+/).length),
    [50, 150],
  );
});
