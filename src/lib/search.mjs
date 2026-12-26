const vocabulary = [
  ['DDD', 'domain driven design'],
  ['TDD', 'test driven development'],
  [
    'CI/CD',
    'continuous integration',
    'continuous delivery',
    'continuous deployment',
  ],
  ['DX', 'developer experience'],
  ['EO', 'elegant objects'],
  ['PIT', 'pitest', 'mutation testing'],
  ['AI', 'artificial intelligence', 'genai'],
  ['OOP', 'object oriented programming'],
];

export function searchable(text) {
  const plain = ' ' + text.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ') + ' ';
  const aliases = vocabulary.filter((group) =>
    group.some((term) =>
      plain.includes(' ' + term.toLowerCase().replace('/', ' ') + ' '),
    ),
  );
  return [text, ...aliases.flat()].join(' ');
}
