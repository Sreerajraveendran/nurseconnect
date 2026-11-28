import sanitize from "sanitize-html";

/**
 * Strips scripting from rich-text authored in the Quill editor.
 *
 * Job descriptions are stored as HTML and rendered by the SPA through
 * `dangerouslySetInnerHTML`. Without this, a recruiter could store
 * `<img src=x onerror=...>` in a posting and have it execute in the browser of
 * every nurse and admin who opens it. Sanitising on write means the stored
 * value is safe for every current and future consumer, not just the one
 * component that remembers to escape it.
 */
const OPTIONS = {
  allowedTags: [
    "p", "br", "b", "strong", "i", "em", "u", "s", "blockquote",
    "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6",
    "a", "span", "pre", "code", "hr",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    span: ["class"],
    "*": ["style"],
  },
  // No javascript:/data: URLs.
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  // Inline styles are limited to what the editor's formatting actually emits.
  allowedStyles: {
    "*": {
      color: [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(/],
      "background-color": [/^#[0-9a-fA-F]{3,6}$/, /^rgb\(/],
      "text-align": [/^left$|^right$|^center$|^justify$/],
    },
  },
  transformTags: {
    // External links must not get access to window.opener.
    a: sanitize.simpleTransform("a", { rel: "noopener noreferrer" }),
  },
};

export default function sanitizeRichText(html) {
  if (typeof html !== "string") return html;
  return sanitize(html, OPTIONS);
}
