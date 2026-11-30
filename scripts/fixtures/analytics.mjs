export function createBrowser(
  hostname,
  response = Response.json({ count: '1,234' }),
) {
  const scripts = [];
  const requests = [];
  const selectors = [];
  const elements = [];
  const counter = {
    dataset: { visitCount: '/articles/an-article/' },
    hidden: true,
    textContent: '',
  };
  const browser = {
    location: { hostname },
    document: {
      querySelector: (selector) => {
        selectors.push(selector);
        return scripts[0] || null;
      },
      querySelectorAll: (selector) => {
        selectors.push(selector);
        return [counter];
      },
      createElement: (tag) => {
        elements.push(tag);
        return { dataset: {} };
      },
      head: { appendChild: (script) => scripts.push(script) },
    },
    fetch: async (...args) => {
      requests.push(args);
      if (response instanceof Error) throw response;
      return response;
    },
  };
  return { browser, scripts, requests, counter, selectors, elements };
}

export const alternateHosts = [
  'localhost',
  '127.0.0.1',
  '192.168.1.2',
  'preview.example.com',
];

export const invalidResponses = [
  ['missing counter', () => new Response(null, { status: 404 })],
  ['disabled counter', () => new Response(null, { status: 403 })],
  ['blocked request', () => new Error('Blocked by browser')],
  [
    'untrusted count',
    () => Response.json({ count: '<script>untrusted</script>' }),
  ],
  ['null count', () => Response.json({ count: null })],
  ['numeric count', () => Response.json({ count: 42 })],
  ['leading non-numeric text', () => Response.json({ count: 'x1' })],
  ['trailing non-numeric text', () => Response.json({ count: '1x' })],
  ['non-whitespace suffix', () => Response.json({ count: '1x2' })],
  ['invalid JSON', () => new Response('Invalid JSON')],
];
