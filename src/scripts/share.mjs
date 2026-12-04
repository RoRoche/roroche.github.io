async function copyToClipboard(browser, value) {
  if (browser.navigator?.clipboard?.writeText) {
    await browser.navigator.clipboard.writeText(value);
    return;
  }

  const helper = browser.document.createElement('textarea');
  helper.value = value;
  helper.setAttribute('readonly', '');
  helper.style.position = 'absolute';
  helper.style.left = '-9999px';
  browser.document.body.append(helper);
  helper.select();
  const copied =
    typeof browser.document.execCommand === 'function' &&
    browser.document.execCommand('copy');
  helper.remove();
  if (!copied) throw new Error('Clipboard API is unavailable.');
}

function isAbortError(error) {
  return Boolean(
    error && typeof error === 'object' && error.name === 'AbortError',
  );
}

export function initializeArticleShare(browser = window) {
  const sections = browser.document.querySelectorAll('[data-article-share]');

  for (const section of sections) {
    const shareButton = section.querySelector('[data-share-button]');
    const copyButton = section.querySelector('[data-copy-button]');
    const status = section.querySelector('[data-share-status]');

    if (!shareButton || !copyButton || !status) continue;

    const shareUrl = section.dataset.shareUrl ?? browser.location.href;
    const shareData = { url: shareUrl };
    if (section.dataset.shareTitle)
      shareData.title = section.dataset.shareTitle;
    if (section.dataset.shareText) shareData.text = section.dataset.shareText;

    const canNativeShare =
      typeof browser.navigator?.share === 'function' &&
      (!browser.navigator?.canShare || browser.navigator.canShare(shareData));

    shareButton.hidden = !canNativeShare;
    copyButton.hidden = false;

    const setStatus = (message) => {
      status.textContent = message;
    };

    const copyUrl = async (message) => {
      try {
        await copyToClipboard(browser, shareUrl);
        setStatus(message);
      } catch (error) {
        setStatus('Could not copy the article URL on this device.');
        console.error('Article URL copy failed.', error);
      }
    };

    copyButton.addEventListener('click', () => {
      void copyUrl('Article URL copied.');
    });

    if (!canNativeShare) continue;

    shareButton.addEventListener('click', async () => {
      try {
        await browser.navigator.share(shareData);
        setStatus('Share sheet opened.');
      } catch (error) {
        if (isAbortError(error)) {
          setStatus('Sharing cancelled.');
          return;
        }
        await copyUrl(
          'Native sharing is unavailable here. Article URL copied.',
        );
      }
    });
  }
}
