import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ExtractionResult {
  text: string;
  pageCount: number | null;
}

/**
 * Handles turning an uploaded file on disk into raw text.
 * Isolated from chunking/normalization so extraction failures (corrupt
 * PDF, scanned-image-only PDF, unsupported format) can be handled with
 * specific, useful error messages rather than a generic 500.
 */
@Injectable()
export class ExtractionService {
  private readonly logger = new Logger(ExtractionService.name);

  async extract(filePath: string, mimeType: string): Promise<ExtractionResult> {
    const ext = path.extname(filePath).toLowerCase();

    if (mimeType === 'application/pdf' || ext === '.pdf') {
      return this.extractPdf(filePath);
    }

    if (
      mimeType === 'text/plain' ||
      mimeType === 'text/markdown' ||
      ext === '.txt' ||
      ext === '.md'
    ) {
      const text = await fs.readFile(filePath, 'utf-8');
      return { text, pageCount: null };
    }

    throw new UnsupportedFileError(
      `Unsupported file type "${mimeType || ext}". Please upload a PDF, TXT, or Markdown file.`,
    );
  }

  private async extractPdf(filePath: string): Promise<ExtractionResult> {
    let pdfParse: any;
    try {
      // Lazy require: pdf-parse has a debug code path that tries to read a
      // local test file at import time in some versions; requiring lazily
      // avoids surprises if the package isn't installed in a dev sandbox.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      pdfParse = require('pdf-parse');
    } catch (err) {
      throw new ExtractionFailedError(
        'PDF processing is temporarily unavailable. Please try again shortly.',
      );
    }

    const buffer = await fs.readFile(filePath);
    if (buffer.length === 0) {
      throw new EmptyDocumentError('This file appears to be empty.');
    }

    try {
      const result = await pdfParse(buffer);
      const text = (result.text ?? '').trim();

      if (!text || text.length < 20) {
        throw new EmptyDocumentError(
          "We couldn't find readable text in this PDF. It may be a scanned image without OCR text - try uploading a text-based PDF instead.",
        );
      }

      return { text, pageCount: result.numpages ?? null };
    } catch (err) {
      if (err instanceof EmptyDocumentError) throw err;
      this.logger.error('PDF extraction failed', err as Error);
      throw new ExtractionFailedError(
        "We couldn't read this PDF. It may be corrupted or password-protected.",
      );
    }
  }
}

export class UnsupportedFileError extends Error {}
export class EmptyDocumentError extends Error {}
export class ExtractionFailedError extends Error {}
