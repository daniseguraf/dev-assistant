import { OpenAI } from 'openai';
import { config } from '../config.js';

const openAiClient = new OpenAI({
  apiKey: config.openaiApiKey,
});

export const createEmbedding = async (text: string): Promise<number[]> => {
  const response = await openAiClient.embeddings.create({
    model: config.openaiEmbeddingModel,
    input: text,
  });

  return response.data[0]?.embedding ?? [];
};

export const createEmbeddings = async (texts: string): Promise<number[][]> => {
  const response = await openAiClient.embeddings.create({
    model: config.openaiEmbeddingModel,
    input: texts,
  });

  return response.data.map((item) => item.embedding);
};
