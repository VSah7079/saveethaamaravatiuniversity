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

function waitForAssets(doc) {
  const imagePromises = Array.from(doc.images).map((img) => {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
      window.setTimeout(done, 4000);
    });
  });

  const fontPromise = doc.fonts?.ready
    ? Promise.race([
        doc.fonts.ready.catch(() => undefined),
        new Promise((resolve) => window.setTimeout(resolve, 4000)),
      ])
    : Promise.resolve();

  return Promise.all([...imagePromises, fontPromise]);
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
        margin: ${pageMargin};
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
