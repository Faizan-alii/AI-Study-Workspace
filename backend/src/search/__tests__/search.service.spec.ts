import { SearchService } from '../search.service';
import { ChunkStore } from '../../documents/chunk.store';
import { DocumentChunk } from '../../documents/document.types';

function makeChunk(overrides: Partial<DocumentChunk>): DocumentChunk {
  return {
    id: Math.random().toString(36),
    documentId: 'doc-1',
    index: 0,
    heading: null,
    text: '',
    approxPage: 1,
    ...overrides,
  };
}

describe('SearchService', () => {
  let chunkStore: jest.Mocked<ChunkStore>;
  let config: { get: jest.Mock };
  let service: SearchService;

  const chunks: DocumentChunk[] = [
    makeChunk({ id: 'c1', text: 'Round Robin scheduling assigns a fixed time quantum to each process.', heading: 'Round Robin' }),
    makeChunk({ id: 'c2', text: 'A deadlock occurs when processes are waiting on resources held by each other.', heading: 'Deadlocks' }),
    makeChunk({ id: 'c3', text: 'The weather today is sunny with a light breeze from the west.', heading: null }),
  ];

  beforeEach(() => {
    chunkStore = { getForDocuments: jest.fn().mockReturnValue(chunks) } as any;
    config = { get: jest.fn().mockReturnValue(6) };
    service = new SearchService(chunkStore, config as any);
  });

  it('ranks the chunk containing the query terms highest', () => {
    const results = service.search('deadlock resources', ['doc-1']);
    expect(results[0].id).toBe('c2');
  });

  it('applies a heading-match boost', () => {
    const results = service.search('round robin', ['doc-1']);
    expect(results[0].id).toBe('c1');
  });

  it('excludes chunks with no term overlap', () => {
    const results = service.search('deadlock', ['doc-1']);
    expect(results.some((r) => r.id === 'c3')).toBe(false);
  });

  it('falls back to the first chunks when the query has no usable keywords', () => {
    const results = service.search('???', ['doc-1'], 2);
    expect(results).toHaveLength(2);
  });

  it('returns an empty array when there are no chunks for the given documents', () => {
    chunkStore.getForDocuments.mockReturnValue([]);
    const results = service.search('deadlock', ['doc-empty']);
    expect(results).toHaveLength(0);
  });
});
