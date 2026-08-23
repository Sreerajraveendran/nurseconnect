import DOMPurify from "dompurify";
import { useMemo } from "react";

/**
 * Renders editor-authored HTML with scripting stripped out.
 *
 * Job descriptions come from the Quill editor and were previously passed
 * straight to `dangerouslySetInnerHTML`, so a recruiter could store
 * `<img src=x onerror=...>` in a posting and run script in the browser of every
 * nurse and admin who opened it.
 *
 * The API also sanitises on write. This is the second layer, and it is the one
 * that protects against the rows already sitting in the database from before
 * that check existed.
 */
export default function SafeHtml({ html, className, as: Tag = "div", ...rest }) {
  const clean = useMemo(
    () =>
      DOMPurify.sanitize(html ?? "", {
        USE_PROFILES: { html: true },
        FORBID_TAGS: ["style", "form", "input", "button"],
        FORBID_ATTR: ["srcset", "formaction", "onerror", "onload"],
      }),
    [html],
  );

  return <Tag className={className} dangerouslySetInnerHTML={{ __html: clean }} {...rest} />;
}
