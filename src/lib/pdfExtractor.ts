/**
 * 100% Client-Side PDF Text Extraction (Zero Server Upload).
 * Lazily imports pdfjs-dist and its bundled worker only when a user uploads a PDF,
 * keeping the initial bundle lean and working offline under strict CSP.
 */

import { sanitizeUntrustedDocumentText } from './nanoEngine';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_PDF_PAGES = 40;
const MAX_EXTRACTED_CHARS = 120_000;

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  truncatedPages: boolean;
}

export async function extractTextFromPdfFile(
  file: File,
  onProgress?: (page: number, totalPages: number) => void
): Promise<PdfExtractionResult> {
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('Please upload a PDF file under 10 MB.');
  }

  const [pdfjsLib, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const pagesToRead = Math.min(totalPages, MAX_PDF_PAGES);
  const pageTexts: string[] = [];
  let charCount = 0;

  try {
    for (let pageNum = 1; pageNum <= pagesToRead; pageNum += 1) {
      onProgress?.(pageNum, pagesToRead);
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();

      let currentLine = '';
      let lastY: number | null = null;
      const lines: string[] = [];

      for (const rawItem of textContent.items) {
        if (!('str' in rawItem)) continue;
        const item = rawItem as { str: string; transform?: number[]; hasEOL?: boolean };
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;

        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
        }
        if (item.hasEOL && currentLine.trim()) {
          lines.push(currentLine.trim());
          currentLine = '';
        }
        lastY = y;
      }

      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }

      const pageStr = lines.join('\n').trim();
      if (pageStr) {
        pageTexts.push(pageStr);
        charCount += pageStr.length;
      }
      if (charCount >= MAX_EXTRACTED_CHARS) break;
    }
  } finally {
    await loadingTask.destroy();
  }

  const combined = sanitizeUntrustedDocumentText(pageTexts.join('\n\n'))
    .slice(0, MAX_EXTRACTED_CHARS)
    .trim();
  if (combined.length < 25) {
    throw new Error(
      'This PDF appears to be a scanned image with no selectable text layer. Please copy/paste the text or run OCR on your device first.'
    );
  }

  return {
    text: combined,
    pageCount: totalPages,
    truncatedPages: totalPages > pagesToRead,
  };
}
