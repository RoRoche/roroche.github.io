export function enableCopy(sample: Element) {
  const button = sample.querySelector('button')!;
  const status = sample.querySelector('[role=status]')!;
  const code = sample.querySelector('pre > code')!;
  let timer: number | undefined;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      status.textContent = 'Copied to clipboard';
      button.textContent = 'Copied';
      timer = window.setTimeout(() => {
        button.textContent = 'Copy';
        status.textContent = '';
      }, 2000);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Code selected. Use your device’s copy command.';
      button.textContent = 'Copy manually';
    }
  });
}
