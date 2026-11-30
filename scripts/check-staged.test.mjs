import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStagedRepository } from './fixtures/check-staged.mjs';

test('checks staged content without changing the working tree or index', (t) => {
  // Arrange
  const { git, run, write } = createStagedRepository(t);
  write('example.js', 'export const value = 1;\n');
  git('add', 'example.js');
  write('example.js', 'export const value=1;\n');

  // Act
  const result = run();

  // Assert
  assert.equal(result.status, 0, 'unstaged formatting must not fail the hook');
  assert.equal(
    git('show', ':example.js').toString(),
    'export const value = 1;\n',
  );
});

test('rejects staged formatting errors even when the working tree is formatted', (t) => {
  // Arrange
  const { git, run, write } = createStagedRepository(t);
  write('example.js', 'export const value=1;\n');
  git('add', 'example.js');
  write('example.js', 'export const value = 1;\n');

  // Act
  const result = run();

  // Assert
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Prettier: example\.js/);
});

test('rejects staged ESLint violations', (t) => {
  // Arrange
  const { git, run, write } = createStagedRepository(t);
  write('example.js', 'const unused = 1;\n');
  git('add', 'example.js');

  // Act
  const result = run();

  // Assert
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no-unused-vars/);
});

test('rejects staged Stylelint violations', (t) => {
  // Arrange
  const { git, run, write } = createStagedRepository(t);
  write('src/styles/site.css', 'a {\n  color: #zzzzzz;\n}\n');
  git('add', 'src/styles/site.css');

  // Act
  const result = run();

  // Assert
  assert.equal(result.status, 1);
  assert.match(result.stderr, /color-no-invalid-hex/);
});

test('honors Prettier ignore rules', (t) => {
  // Arrange
  const { git, run, write } = createStagedRepository(t);
  write('ignored.js', 'export const value=1;\n');
  git('add', 'ignored.js');

  // Act
  const result = run();

  // Assert
  assert.equal(result.status, 0);
});
