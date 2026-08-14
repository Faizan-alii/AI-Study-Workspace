import { normalizeText, splitIntoBlocks, buildChunks, chunkDocumentText } from '../chunking.util';

describe('chunking.util', () => {
  describe('normalizeText', () => {
    it('collapses excess whitespace and blank lines', () => {
      const raw = 'Hello    world\r\n\r\n\r\n\r\nNext paragraph  ';
      const result = normalizeText(raw);
      expect(result).toBe('Hello world\n\nNext paragraph');
    });

    it('strips null bytes', () => {
      expect(normalizeText('a\u0000b')).toBe('ab');
    });
  });

  describe('splitIntoBlocks', () => {
    it('detects short title-case lines as headings', () => {
      const blocks = splitIntoBlocks('Introduction\n\nThis is a longer paragraph about the topic at hand.');
      expect(blocks[0]).toEqual({ text: 'Introduction', isHeading: true });
      expect(blocks[1].isHeading).toBe(false);
    });

    it('does not treat long paragraphs as headings', () => {
      const longPara =
        'This is a fairly long paragraph that goes on for a while and should not be mistaken for a heading because it has too many words in it.';
      const blocks = splitIntoBlocks(longPara);
      expect(blocks[0].isHeading).toBe(false);
    });
  });

  describe('buildChunks', () => {
    it('keeps a heading attached to the paragraph that follows it', () => {
      const blocks = [
        { text: 'Deadlocks', isHeading: true },
        { text: 'A deadlock occurs when processes wait on each other forever.', isHeading: false },
      ];
      const chunks = buildChunks(blocks, 1000, 100);
      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toContain('Deadlocks');
      expect(chunks[0].text).toContain('A deadlock occurs');
      expect(chunks[0].heading).toBe('Deadlocks');
    });

    it('splits into multiple chunks once the size limit is exceeded', () => {
      const blocks = Array.from({ length: 10 }, (_, i) => ({
        text: `Paragraph number ${i} with some filler content to take up space in the chunk.`,
        isHeading: false,
      }));
      const chunks = buildChunks(blocks, 200, 20);
      expect(chunks.length).toBeGreaterThan(1);
    });

    it('carries overlap text into the next chunk', () => {
      const blocks = [
        { text: 'A'.repeat(150), isHeading: false },
        { text: 'B'.repeat(150), isHeading: false },
      ];
      const chunks = buildChunks(blocks, 150, 50);
      expect(chunks.length).toBeGreaterThanOrEqual(2);
      // the tail of chunk 1 should reappear at the start of chunk 2
      const tailOfFirst = chunks[0].text.slice(-30);
      expect(chunks[1].text.startsWith(tailOfFirst.slice(0, 10))).toBe(true);
    });
  });

  describe('chunkDocumentText (end-to-end)', () => {
    it('produces at least one chunk for simple content', () => {
      const chunks = chunkDocumentText('Heading\n\nSome content here.', 1000, 100);
      expect(chunks.length).toBeGreaterThan(0);
    });

    it('returns no chunks for empty input', () => {
      const chunks = chunkDocumentText('   \n\n  ', 1000, 100);
      expect(chunks).toHaveLength(0);
    });
  });
});
