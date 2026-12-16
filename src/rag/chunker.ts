import * as fs from 'fs/promises';
import * as path from 'path';
import type { Chunk } from '../types.js';

const MAX_CHUNK_SIZE = 2000;

export const chunkMarkdown = (markdown: string, filePath: string): Chunk[] => {
  const fileName = path.basename(filePath);
  const chunks: Chunk[] = [];
  const sections = markdown.split(/(?=^## )/m);

  let globalPosition = 0;
  let lastParagraph = '';

  for (const section of sections) {
    if (!section.trim()) continue;

    const lines = section.split('\n');
    const firstLine = lines[0] ?? '';
    const isHeading = firstLine.startsWith('## ');
    const heading = isHeading ? firstLine.slice(2).trim() : '(Introducción)';

    if (section.length <= MAX_CHUNK_SIZE) {
      const chunkContent = lastParagraph ? `${lastParagraph}\n\n${section.trim()}` : section.trim();

      chunks.push({
        id: `${fileName}-${globalPosition}`,
        content: chunkContent,
        metadata: {
          source: filePath,
          heading,
          position: globalPosition,
          charCount: chunkContent.length,
        },
      });

      const paragraphs = section.trim().split(/\n\n+/);
      lastParagraph = paragraphs[paragraphs.length - 1] ?? '';
      globalPosition++;
      continue;
    }

    const paragraphs = section.split(/\n\n+/).filter((p) => p.trim().length > 0);
    let currentChunk = lastParagraph ? `${lastParagraph}\n\n` : '';

    for (let index = 0; index < paragraphs.length; index++) {
      const paragraph = paragraphs[index] ?? '';

      if (currentChunk.length > 0 && currentChunk.length + paragraph.length > MAX_CHUNK_SIZE) {
        const chunkContent = isHeading ? `${heading}\n\n${currentChunk.trim()}` : currentChunk.trim();

        chunks.push({
          id: `${fileName}-${globalPosition}`,
          content: chunkContent,
          metadata: {
            source: filePath,
            heading,
            position: globalPosition,
            charCount: chunkContent.length,
          },
        });

        const chunkParagraphs = currentChunk.trim().split(/\n\n+/);
        lastParagraph = chunkParagraphs[chunkParagraphs.length - 1] ?? '';
        currentChunk = `${lastParagraph}\n\n`;
        globalPosition++;
      }

      currentChunk += paragraph + '\n\n';
    }

    if (currentChunk.length > 0) {
    }
  }
};
