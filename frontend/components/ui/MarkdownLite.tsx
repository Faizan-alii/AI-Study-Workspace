/**
 * Tiny markdown renderer covering exactly what Gemini's summary/explain
 * output uses: ##/### headings, bullet lists, numbered lists, and
 * **bold** inline spans. Not a general-purpose markdown parser - kept
 * intentionally small rather than pulling in a dependency for a few tags.
 */
function renderInline(text: string, keyPrefix: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={`${keyPrefix}-${i}`} className="font-semibold text-ink-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={`${keyPrefix}-${i}`}>{part}</span>
    ),
  );
}

export function MarkdownLite({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: JSX.Element[] = [];
  let listBuffer: string[] = [];
  let listOrdered = false;

  const flushList = (key: string) => {
    if (listBuffer.length === 0) return;
    const Tag = listOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag key={key} className={listOrdered ? 'list-decimal pl-5 space-y-1 my-2' : 'list-disc pl-5 space-y-1 my-2'}>
        {listBuffer.map((item, i) => (
          <li key={i} className="text-sm text-ink-700 leading-relaxed">
            {renderInline(item, `${key}-li-${i}`)}
          </li>
        ))}
      </Tag>,
    );
    listBuffer = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    const headingMatch = trimmed.match(/^(#{2,4})\s+(.*)/);
    const bulletMatch = trimmed.match(/^[-*]\s+(.*)/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.*)/);

    if (headingMatch) {
      flushList(`list-${idx}`);
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const className =
        level === 2
          ? 'font-serif text-lg font-medium text-ink-900 mt-6 mb-2.5 first:mt-0'
          : 'text-[13.5px] font-semibold text-ink-800 mt-4 mb-1.5 uppercase tracking-wide';
      blocks.push(
        <p key={idx} className={className}>
          {renderInline(text, `h-${idx}`)}
        </p>,
      );
    } else if (bulletMatch) {
      if (listOrdered) flushList(`list-${idx}`);
      listOrdered = false;
      listBuffer.push(bulletMatch[1]);
    } else if (numberedMatch) {
      if (!listOrdered) flushList(`list-${idx}`);
      listOrdered = true;
      listBuffer.push(numberedMatch[1]);
    } else if (trimmed.length === 0) {
      flushList(`list-${idx}`);
    } else {
      flushList(`list-${idx}`);
      blocks.push(
        <p key={idx} className="text-sm text-ink-700 leading-relaxed my-1.5">
          {renderInline(trimmed, `p-${idx}`)}
        </p>,
      );
    }
  });
  flushList('list-end');

  return <div>{blocks}</div>;
}
