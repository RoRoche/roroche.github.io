const central = 'https://repo.maven.apache.org/maven2/com/github/roroche';
const versionPattern = /^\d+\.\d+\.\d+$/;
const percentage = /^(?:100(?:\.0+)?|\d{1,2}(?:\.\d+)?)%$/;

export function extractDocs(name: string, markdown: string) {
  const features =
    markdown
      .split(/^## .*Features\s*$/m)[1]
      ?.split(/^## /m)[0]
      ?.split('\n')
      .filter((line) => line.startsWith('- '))
      .map((line) =>
        line
          .slice(2)
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replaceAll('`', '')
          .trim(),
      )
      .filter((line) => line && line.length < 220)
      .slice(0, 12) ?? [];
  const usage = markdown.split(/^## .*Usage\s*$/m)[1] ?? '';
  const blocks = [
    ...usage.matchAll(/^```(java|xml|shell)\r?\n([\s\S]*?)^```/gm),
  ];
  const selections: Record<string, string[]> = {
    eoconfig: ['new OverlayConfiguration', 'traces()'],
    eorules: [
      'new RecommendedProfile',
      'new BaselinedProfile',
      '@SuppressEoRule',
    ],
    kstreamsmatchers: ['new OutputTopicContains', 'new ConsumerPolls'],
    'class-diagram-maven-plugin': [
      '<plugin>',
      'class-diagram:generate',
      'class-diagram:snapshot',
      'class-diagram:diff',
    ],
  };
  const snippets = selections[name].map((marker) =>
    blocks.find(([, , code]) => code.includes(marker))?.[2].trim(),
  );
  if (
    !features.length ||
    !snippets.every((code): code is string => !!code && code.length < 3000)
  )
    return;
  return { features, snippets };
}

type Documentation = NonNullable<ReturnType<typeof extractDocs>>;
type Snapshot = Documentation & { version: string; java: number };
export function installation(name: string, version: string) {
  if (!versionPattern.test(version)) throw new Error('Invalid Maven version');
  if (name === 'class-diagram-maven-plugin')
    return [
      {
        label: 'Maven',
        lang: 'xml' as const,
        code: `<build>
  <plugins>
    <plugin>
      <groupId>com.github.roroche</groupId>
      <artifactId>${name}</artifactId>
      <version>${version}</version>
    </plugin>
  </plugins>
</build>`,
      },
    ];
  const deps = name === 'eorules' ? ['eorules-annotations', name] : [name];
  const test = (id: string) => id === 'eorules' || id === 'kstreamsmatchers';
  const gradle = (kotlin: boolean) =>
    'dependencies {\n' +
    deps
      .map((id) => {
        const scope = test(id) ? 'testImplementation' : 'implementation';
        const coordinate = `com.github.roroche:${id}:${version}`;
        return kotlin
          ? `  ${scope}("${coordinate}")`
          : `  ${scope} '${coordinate}'`;
      })
      .join('\n') +
    '\n}';
  return [
    {
      label: 'Maven',
      lang: 'xml' as const,
      code: deps
        .map(
          (id) => `<dependency>
  <groupId>com.github.roroche</groupId>
  <artifactId>${id}</artifactId>
  <version>${version}</version>${test(id) ? '\n  <scope>test</scope>' : ''}
</dependency>`,
        )
        .join('\n'),
    },
    { label: 'Gradle Kotlin', lang: 'kotlin' as const, code: gradle(true) },
    { label: 'Gradle Groovy', lang: 'groovy' as const, code: gradle(false) },
  ];
}

export async function collectProject(
  name: string,
  snapshot: Snapshot,
  request: typeof fetch = fetch,
) {
  const api = 'https://api.github.com/repos/RoRoche/' + name;
  const github = 'https://github.com/RoRoche/' + name;
  const maven =
    'https://central.sonatype.com/artifact/com.github.roroche/' + name;
  const signal = AbortSignal.timeout(9000);
  async function read(url: string) {
    try {
      const response = await request(url, { signal });
      if (!response.ok) return;
      const text = await response.text();
      if (text.length > 1000000) return;
      return { text, headers: response.headers };
    } catch {
      return;
    }
  }
  async function json(url: string) {
    const data = await read(url);
    if (!data) return;
    try {
      return JSON.parse(data.text);
    } catch {
      return;
    }
  }
  const badge = {
    build: github + '/actions/workflows/build-java.yml/badge.svg?branch=main',
    coverage: `https://codecov.io/github/RoRoche/${name}/graph/badge.svg?branch=main`,
    mutation: `https://badge-api.stryker-mutator.io/github.com/RoRoche/${name}/main`,
  };
  async function published() {
    const xml = (await read(central + '/' + name + '/maven-metadata.xml'))
      ?.text;
    const version = xml?.match(/<release>([^<]+)<\/release>/)?.[1];
    if (
      !version ||
      !versionPattern.test(version) ||
      !xml?.includes(`<artifactId>${name}</artifactId>`)
    )
      return;
    const pom = async (id: string) =>
      read(`${central}/${id}/${version}/${id}-${version}.pom`);
    const [artifact, parent, annotations] = await Promise.all([
      pom(name),
      name === 'eorules' ? pom('eorules-parent') : undefined,
      name === 'eorules' ? pom('eorules-annotations') : undefined,
    ]);
    if (
      !artifact?.text.includes(`<artifactId>${name}</artifactId>`) ||
      (name === 'eorules' &&
        !annotations?.text.includes(
          '<artifactId>eorules-annotations</artifactId>',
        ))
    )
      return;
    const java = (parent ?? artifact).text.match(
      /<java.version>(\d{1,2})<\/java.version>/,
    )?.[1];
    const date = Date.parse(artifact.headers.get('last-modified') ?? '');
    return {
      version,
      java: java ? Number(java) : undefined,
      date: Number.isFinite(date)
        ? new Date(date).toISOString().slice(0, 10)
        : undefined,
    };
  }
  async function documentation(version: string) {
    for (const ref of [version, 'v' + version, 'main']) {
      const data = await read(
        `https://raw.githubusercontent.com/RoRoche/${name}/${ref}/README.md`,
      );
      const docs = data && extractDocs(name, data.text);
      if (docs) return { ...docs, ref };
    }
  }
  const publication = published();
  const [
    artifact,
    repo,
    contributors,
    release,
    runs,
    cov,
    mutation,
    guide,
    content,
  ] = await Promise.all([
    publication,
    json(api),
    read(api + '/contributors?per_page=1'),
    json(api + '/releases/latest'),
    json(api + '/actions/workflows/build-java.yml/runs?branch=main&per_page=1'),
    read(badge.coverage),
    json(badge.mutation),
    read(
      `https://raw.githubusercontent.com/RoRoche/${name}/main/CONTRIBUTING.md`,
    ),
    // Read the matching tag first. Untagged releases use the documented main branch.
    publication.then((item) =>
      documentation(item?.version ?? snapshot.version),
    ),
  ]);
  const version = artifact?.version ?? snapshot.version;

  const number = (value: unknown) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
      ? value
      : undefined;
  const valid = repo?.full_name === 'RoRoche/' + name ? repo : undefined;
  const license = valid?.license?.spdx_id;
  const last = contributors?.headers
    .get('link')
    ?.match(/[?&]page=(\d+)>; rel="last"/)?.[1];
  let count: number | undefined;
  if (contributors) {
    try {
      const users = JSON.parse(contributors.text);
      if (
        Array.isArray(users) &&
        users.every((user) => typeof user?.login === 'string')
      )
        count = last ? number(Number(last)) : users.length;
    } catch {
      /* Ignore unavailable GitHub data. */
    }
  }
  const coverage = cov?.text.match(/>([\d.]+%)</)?.[1];
  const score = mutation?.message;
  const run = runs?.workflow_runs?.[0];
  const build = run?.status === 'completed' ? run.conclusion : run?.status;
  const tag = release?.tag_name;
  const publishedAt = Date.parse(release?.published_at);
  const latest =
    typeof tag === 'string' &&
    /^v?\d+\.\d+\.\d+$/.test(tag) &&
    Number.isFinite(publishedAt) &&
    !release.draft &&
    !release.prerelease
      ? {
          tag,
          date: new Date(publishedAt).toISOString().slice(0, 10),
          url: github + '/releases/tag/' + tag,
          notes:
            typeof release.body === 'string'
              ? (release.body
                  .split('\n')
                  .filter((s: string) => /^[-*] /.test(s))
                  .map((s: string) =>
                    s
                      .slice(2)
                      .split(' by @')[0]
                      .replace(/^:[\w-]+: /, '')
                      .trim(),
                  )
                  .filter((s: string) => s.length > 0 && s.length < 150)
                  .slice(0, 3) as string[])
              : [],
        }
      : undefined;
  return {
    name,
    github,
    maven,
    version,
    verified: !!artifact,
    java: artifact ? artifact.java : snapshot.java,
    date: artifact?.date,
    stars: number(valid?.stargazers_count),
    forks: number(valid?.forks_count),
    contributors: count,
    license:
      typeof license === 'string' &&
      license !== 'NOASSERTION' &&
      /^[\w.-]+$/.test(license)
        ? license
        : undefined,
    build:
      typeof build === 'string' &&
      [
        'success',
        'failure',
        'cancelled',
        'in_progress',
        'queued',
        'skipped',
        'timed_out',
      ].includes(build)
        ? build.replaceAll('_', ' ')
        : undefined,
    coverage: coverage && percentage.test(coverage) ? coverage : undefined,
    mutation:
      typeof score === 'string' && percentage.test(score) ? score : undefined,
    guide: guide?.text.trim()
      ? github + '/blob/main/CONTRIBUTING.md'
      : github + '/issues',
    latest,
    docs: content ?? { ...snapshot, ref: 'local' },
    exampleVersion: content ? version : snapshot.version,
  };
}
