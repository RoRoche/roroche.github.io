export function enableCopy(
  sample: Element,
  source = 'pre > code',
  successLabel?: string,
) {
  const button = sample.querySelector('button')!;
  const status = sample.querySelector('[role=status]')!;
  const code = sample.querySelector<HTMLElement>(source)!;
  const french = button.lang === 'fr';
  const initial = button.textContent;
  let timer: number | undefined;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      status.textContent = french
        ? 'Texte copié dans le presse-papiers'
        : 'Copied to clipboard';
      button.textContent = successLabel ?? (french ? 'Copié' : 'Copied');
      timer = window.setTimeout(() => {
        button.textContent = initial;
        status.textContent = '';
      }, 2000);
    } catch {
      code.hidden = false;
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = french
        ? 'Texte sélectionné. Utilisez la commande de copie de votre appareil.'
        : 'Text selected. Use your device’s copy command.';
      button.textContent = french ? 'Copier manuellement' : 'Copy manually';
    }
  });
}
