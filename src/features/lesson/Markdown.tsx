import { useMemo } from "react";
import { highlightPython, renderMarkdown } from "./renderMarkdown";

/** Lesson Markdown. markdown-it escapes any raw HTML, so this is safe to inject. */
export function Markdown({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return (
    <div
      className={className ? `md ${className}` : "md"}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Read-only, highlighted Python. */
export function CodeBlock({ code, testId }: { code: string; testId?: string }) {
  const html = useMemo(() => highlightPython(code), [code]);
  return (
    <div className="code-block" data-testid={testId} dangerouslySetInnerHTML={{ __html: html }} />
  );
}
