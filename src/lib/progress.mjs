export const storageKey = 'learning-progress:v1';

export function readProgress(value) {
  try {
    const data = JSON.parse(value);
    return new Map(
      Object.entries(data).filter(
        ([key, url]) =>
          /^[a-z-]+\/[a-z-]+$/.test(key) &&
          typeof url === 'string' &&
          url.length > 0,
      ),
    );
  } catch {
    return new Map();
  }
}

export function progressFor(steps, saved) {
  const remaining = steps.filter((step) => !saved.has(step.key));
  const updated = steps.filter(
    (step) => saved.has(step.key) && saved.get(step.key) !== step.url,
  );
  return {
    count: steps.length - remaining.length,
    next: remaining[0],
    updated,
  };
}
