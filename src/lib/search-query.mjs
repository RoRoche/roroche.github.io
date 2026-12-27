// Query aliases stay separate from the vocabulary used by the topic classifier.
const equivalents = [
  ['software architecture', 'architecture logicielle'],
  ['software quality', 'qualité logicielle'],
  ['unit testing', 'tests unitaires'],
  ['mutation testing', 'tests par mutation'],
  ['artificial intelligence', 'intelligence artificielle'],
  ['technical leadership', 'leadership technique', 'tech lead'],
  ['object oriented programming', 'programmation orientée objet'],
  ['developer experience', 'expérience développeur', 'devex'],
  ['software craftsmanship', 'artisanat logiciel'],
  ['automation', 'automatisation'],
  ['continuous integration', 'intégration continue', 'ci'],
  ['continuous delivery', 'cd'],
  ['technical debt', 'dette technique'],
  ['cognitive debt', 'dette cognitive'],
  ['continuous architecture review', 'car'],
  ['property based testing', 'pbt'],
  ['test commit revert', 'tcr'],
  ['large language model', 'llm'],
  ['generative ai', 'genai'],
  ['open source', 'oss', 'open source software'],
  ['java user group', 'jug'],
];

export function normalizeQuery(value) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim();
}

export function searchQuery(value) {
  const key = normalizeQuery(value);
  return (
    equivalents.find((group) =>
      group.some((term) => normalizeQuery(term) === key),
    )?.[0] ?? value
  );
}
