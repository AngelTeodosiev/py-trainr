/** Renders text with `backtick` spans as <code>. Markdown rendering arrives in a later phase. */
export function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text
        .split("`")
        .map((part, index) => (index % 2 === 1 ? <code key={index}>{part}</code> : part))}
    </>
  );
}
