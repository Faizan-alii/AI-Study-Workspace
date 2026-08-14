export type DocumentStatus =
  | 'uploaded'
  | 'extracting'
  | 'chunking'
  | 'indexing'
  | 'ready'
  | 'failed';

export interface DocumentChunk {
  id: string;
  documentId: string;
  index: number;
  heading: string | null;
  text: string;
  /** Rough page estimate for source citation (best-effort, not exact) */
  approxPage: number;
}

export interface StudyDocument {
  id: string;
  title: string;
  fileName: string;
  storedFileName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  statusMessage: string | null;
  pageCount: number | null;
  wordCount: number | null;
  chunkCount: number | null;
  createdAt: string;
  updatedAt: string;
  error: string | null;
}

export interface IngestionJob {
  id: string;
  documentId: string;
  filePath: string;
  mimeType: string;
  createdAt: string;
}
