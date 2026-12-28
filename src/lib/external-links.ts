export function externalLinks(
  root: {
    querySelectorAll(
      selector: string,
    ): Iterable<Pick<Element, 'getAttribute' | 'setAttribute'>>;
  },
  url: URL,
  site?: URL,
) {
  for (const a of root.querySelectorAll('a[href]')) {
    const dest = URL.parse(a.getAttribute('href')!, url);
    if (
      !dest ||
      !['https:', 'http:'].includes(dest.protocol) ||
      dest.origin === url.origin ||
      dest.origin === site?.origin
    )
      continue;
    a.setAttribute('target', '_blank');
    const rel = new Set(
      (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean),
    );
    rel.delete('opener');
    rel.add('noopener');
    rel.add('noreferrer');
    a.setAttribute('rel', [...rel].join(' '));
  }
}
