/**
 * Centralized, typed configuration.
 * All environment access should go through this file so defaults and
 * parsing live in exactly one place (no magic numbers scattered around).
 */
export interface AppConfig {
  port: number;
  gemini: {
    apiKey: string;
    fastModel: string;
    reasoningModel: string;
  };
  ingestion: {
    chunkSizeChars: number;
    chunkOverlapChars: number;
    maxDocumentChars: number;
    maxUploadSizeMb: number;
  };
  search: {
    topK: number;
  };
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3001', 10),
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    fastModel: process.env.GEMINI_FAST_MODEL ?? 'gemini-1.5-flash',
    reasoningModel: process.env.GEMINI_REASONING_MODEL ?? 'gemini-1.5-pro',
  },
  ingestion: {
    chunkSizeChars: parseInt(process.env.CHUNK_SIZE_CHARS ?? '1800', 10),
    chunkOverlapChars: parseInt(process.env.CHUNK_OVERLAP_CHARS ?? '200', 10),
    maxDocumentChars: parseInt(process.env.MAX_DOCUMENT_CHARS ?? '400000', 10),
    maxUploadSizeMb: parseInt(process.env.MAX_UPLOAD_SIZE_MB ?? '25', 10),
  },
  search: {
    topK: parseInt(process.env.SEARCH_TOP_K ?? '6', 10),
  },
});
