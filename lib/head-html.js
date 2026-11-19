// Turns admin-entered head HTML into plain descriptors that the root layout
// renders as real React elements (so <script> tags execute in the server HTML).
// Only script, style, noscript, meta, link and base are kept. Everything else is dropped.

const ATTR_MAP = {
  class: "className",
  charset: "charSet",
  crossorigin: "crossOrigin",
  "http-equiv": "httpEquiv",
  referrerpolicy: "referrerPolicy",
  fetchpriority: "fetchPriority",
  nomodule: "noModule",
  hreflang: "hrefLang",
  imagesrcset: "imageSrcSet",
  imagesizes: "imageSizes",
};

const BOOLEAN_ATTRS = new Set(["async", "defer", "nomodule", "noModule"]);

function parseAttrs(source) {
  const props = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(source))) {
    const raw = m[1].toLowerCase();
    // Inline event handlers and style strings are not valid React props.
    if (raw.startsWith("on") || raw === "style") continue;
    const name = ATTR_MAP[raw] || raw;
    const value = m[2] ?? m[3] ?? m[4];
    props[name] = value === undefined || BOOLEAN_ATTRS.has(name) ? true : value;
  }
  return props;
}

export function parseHeadHtml(html) {
  if (!html) return [];
  const cleaned = String(html).replace(/<!--[\s\S]*?-->/g, "");
  const re = /<(script|style|noscript)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<(meta|link|base)\b([^>]*?)\/?>/gi;
  const items = [];
  let m;
  while ((m = re.exec(cleaned))) {
    if (m[1]) {
      const inner = m[3].trim();
      items.push({ tag: m[1].toLowerCase(), props: parseAttrs(m[2]), inner: inner || undefined });
    } else {
      items.push({ tag: m[4].toLowerCase(), props: parseAttrs(m[5]), inner: undefined });
    }
  }
  return items;
}
