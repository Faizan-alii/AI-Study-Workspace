/**
 * CHUNKING STRATEGY
 * -----------------
 * Sending an entire PDF to Gemini on every request is slow, expensive, and
 * blows past context limits for larger documents. Instead we break each
 * document into overlapping, semantically-coherent chunks once (at ingest
 * time) and later retrieve only the top-K relevant chunks per query
 * (see search/search.service.ts).
 *
 * Naively splitting every N characters cuts sentences and headings in half,
 * which hurts both retrieval quality (keyword matches land on fragments)
 * and Gemini's ability to reason about a chunk in isolation. Instead we:
 *
 *   1. Split the normalized text into "blocks" using blank lines and
 *      heading-like lines (short lines, Title Case / ALL CAPS / numbered
 *      sections such as "1. Introduction") as natural boundaries.
 *   2. Greedily pack consecutive blocks into a chunk until adding the next
 *      block would exceed `chunkSizeChars`, so headings stay attached to
 *      the paragraphs that follow them.
 *   3. Carry the tail of each chunk (`chunkOverlapChars`) into the start of
 *      the next chunk, so an idea that spans a chunk boundary isn't lost
 *      when only one chunk is retrieved.
 *
 * This keeps chunks readable, keeps headings with their content, and still
 * respects hard size limits so nothing sent to Gemini is unbounded.
 */

export interface RawBlock {
  text: string;
  isHeading: boolean;
}

const HEADING_PATTERNS = [
  /^\s*(chapter|section|unit|part)\s+\d+/i,
  /^\s*\d+(\.\d+)*\s+[A-Z]/, // "1.2 Process Scheduling"
  /^\s*[A-Z][A-Za-z0-9 ,'-]{2,60}$/, // short Title Case / ALL CAPS line
];

function isLikelyHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length === 0 || trimmed.length > 80) return false;
  if (trimmed.split(' ').length > 10) return false;
  return HEADING_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/** Collapse excess whitespace, normalize line endings, drop control chars. */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

/** Split normalized text into heading / paragraph blocks. */
export function splitIntoBlocks(text: string): RawBlock[] {
  const rawParagraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const blocks: RawBlock[] = [];

  for (const para of rawParagraphs) {
    const lines = para.split('\n');
    // A paragraph consisting of a single short line is very likely a heading.
    if (lines.length === 1 && isLikelyHeading(lines[0])) {
      blocks.push({ text: lines[0].trim(), isHeading: true });
    } else {
      blocks.push({ text: para.trim(), isHeading: false });
    }
  }
  return blocks;
}

export interface BuiltChunk {
  heading: string | null;
  text: string;
}

export function buildChunks(
  blocks: RawBlock[],
  chunkSizeChars: number,
  chunkOverlapChars: number,
): BuiltChunk[] {
  const chunks: BuiltChunk[] = [];
  let currentText = '';
  let currentHeading: string | null = null;

  const flush = () => {
    if (currentText.trim().length === 0) return;
    chunks.push({ heading: currentHeading, text: currentText.trim() });
  };

  for (const block of blocks) {
    const addition = (currentText ? '\n\n' : '') + block.text;

    if (block.isHeading) {
      // Starting a new logical section - flush what we have so headings
      // introduce fresh chunks rather than getting buried mid-chunk.
      if (currentText.length + addition.length > chunkSizeChars && currentText.length > 0) {
        flush();
        const overlapTail = currentText.slice(-chunkOverlapChars);
        currentText = overlapTail;
      }
      currentHeading = block.text;
      currentText += (currentText ? '\n\n' : '') + block.text;
      continue;
    }

    if (currentText.length + addition.length > chunkSizeChars) {
      flush();
      const overlapTail = currentText.slice(-chunkOverlapChars);
      currentText = (overlapTail ? overlapTail + '\n\n' : '') + block.text;
    } else {
      currentText += addition;
    }
  }

  flush();
  return chunks;
}

export function chunkDocumentText(
  text: string,
  chunkSizeChars: number,
  chunkOverlapChars: number,
): BuiltChunk[] {
  const normalized = normalizeText(text);
  const blocks = splitIntoBlocks(normalized);
  return buildChunks(blocks, chunkSizeChars, chunkOverlapChars);
}
