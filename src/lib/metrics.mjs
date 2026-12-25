export function careerYears(now) {
  // October 2010 is the first month of the career shown on About.
  return now.getUTCFullYear() - 2010 - Number(now.getUTCMonth() < 9);
}

export function publishedCounts(articles, talks, now) {
  const today = now.toISOString().slice(0, 10);
  return {
    articles: articles.filter(({ data }) => !data.draft).length,
    talks: talks.filter(({ date }) => date <= today).length,
  };
}

const excludedTools = new Set(['eo-plantuml-builder']);

export async function discoverTools(projects, request = fetch) {
  const signal = AbortSignal.timeout(5000);
  try {
    const index = await request(
      'https://repo.maven.apache.org/maven2/com/github/roroche/',
      { signal },
    );
    if (!index.ok) return [];
    const known = new Set(
      projects.flatMap(({ name, artifact }) => [name, artifact]),
    );
    const names = new Set();
    for (const [, name] of (await index.text()).matchAll(
      /href="([a-z0-9][a-z0-9-]*)\/"/g,
    )) {
      if (!known.has(name) && !excludedTools.has(name)) names.add(name);
    }
    const candidates = [...names];
    if (candidates.length > 30) return [];
    const matches = await Promise.all(
      candidates.map(async (name) => {
        const response = await request(
          'https://api.github.com/repos/RoRoche/' + name,
          { signal },
        );
        if (response.status === 404) return false;
        if (!response.ok) throw new Error('GitHub unavailable');
        const repo = await response.json();
        return (
          repo.full_name === 'RoRoche/' + name &&
          repo.fork === false &&
          repo.archived === false &&
          repo.private === false
        );
      }),
    );
    return candidates.filter((_, index) => matches[index]);
  } catch {
    return [];
  }
}
