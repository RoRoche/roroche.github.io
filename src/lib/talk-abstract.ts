// Captures alternate with plain text. Leave identifiers such as snake_case intact.
export function abstractParts(text: string) {
  return text.split(
    /(?<![\p{L}\p{N}_])_(?!\s)([^_\n]+?)(?<!\s)_(?![\p{L}\p{N}_])/u,
  );
}

export function abstractText(text: string) {
  return abstractParts(text).join('');
}
