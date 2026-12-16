interface ChunkRow {
  id: string;
  content: string;
  source: string;
  heading: string;
  position: number;
  char_count: number;
}

interface SearchRow extends ChunkRow {
  distance: number;
}

const serializeEmbedding = (embedding: number[]): Buffer => {
  const float32 = new Float32Array(embedding);
  return Buffer.from(float32.buffer);
};
