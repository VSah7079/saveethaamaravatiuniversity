function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function collectStylesHtml() {
  const nodes = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'));
  return nodes
    .map((node) => {
      if (node.tagName === "LINK") {
        const href = node.getAttribute("href");
        if (!href) return "";
        const resolved = new URL(href, window.location.href).href;
        return `<link rel="stylesheet" href="${escapeHtml(resolved)}" />`;
      }
      return `<style>${node.textContent || ""}</style>`;
    })
    .join("\n");
}

async function waitForAssets(doc) {
  const imagePromises = Array.from(doc.images).map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      window.setTimeout(done, 5000);
    });
  });

  const fontPromises = [];
  if (doc.fonts?.load) {
    fontPromises.push(
      doc.fonts.load('400 51px "Old English Text MT"').catch(() => undefined),
      doc.fonts.load('400 44px "UnifrakturMaguntia"').catch(() => undefined),
      doc.fonts.load('700 44px "UnifrakturCook"').catch(() => undefined),
      doc.fonts.load('700 36px "Playfair Display"').catch(() => undefined),
      doc.fonts.load('700 14px "Inter"').catch(() => undefined),
    );
  }
  if (doc.fonts?.ready) {
    fontPromises.push(
      doc.fonts.ready.catch(() => undefined),
    );
  }
  const fontWait = Promise.race([
    Promise.all(fontPromises),
    new Promise((resolve) => window.setTimeout(resolve, 5000)),
  ]);

  await Promise.all([...imagePromises, fontWait]);
  await new Promise((resolve) => window.setTimeout(resolve, 120));
}

/**
 * Prints only the provided DOM element inside an isolated hidden iframe
 * so sidebars, toolbars, backdrops, and unrelated styles never leak into
 * the printed output or saved PDF.
 */
export async function printElementOnly(
  element,
  {
    title = document.title,
    pageSize = "A4 portrait",
    pageMargin = "0",
    extraCss = "",
    onError,
  } = {},
) {
  if (!element) return;

  const existingFrame = document.getElementById("sau-print-frame");
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "sau-print-frame";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    iframe.remove();
    onError?.("Print preview could not be initialized.");
    return;
  }

  const stylesHtml = collectStylesHtml();
  const safeTitle = escapeHtml(title);
  const safeBase = escapeHtml(`${window.location.origin}/`);
  const htmlMarkup = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <base href="${safeBase}" />
    <title>${safeTitle}</title>
    ${stylesHtml}
    <style>
      @page {
        size: ${pageSize};
        margin: ${pageMargin} !important;
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
      }
      *, *::before, *::after {
        box-sizing: border-box;
        print-color-adjust: exact !important;
        -webkit-print-color-adjust: exact !important;
      }
      ${extraCss}
    </style>
  </head>
  <body class="sau-print-body">
    ${element.outerHTML}
  </body>
</html>`;

  frameDoc.open();
  frameDoc.write(htmlMarkup);
  frameDoc.close();

  await waitForAssets(frameDoc);
  await new Promise((resolve) => iframe.contentWindow.requestAnimationFrame(() => resolve()));

  const previousTitle = document.title;
  document.title = title;

  const cleanup = () => {
    document.title = previousTitle;
    window.setTimeout(() => {
      iframe.remove();
    }, 300);
  };

  iframe.contentWindow.addEventListener("afterprint", cleanup, { once: true });

  try {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  } catch (error) {
    cleanup();
    onError?.(error instanceof Error ? error.message : "Printing failed.");
    return;
  }

  window.setTimeout(() => {
    if (document.title === title) {
      document.title = previousTitle;
    }
  }, 1500);
}
