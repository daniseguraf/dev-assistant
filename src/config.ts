import { config as dotenvConfig } from 'dotenv';
import { AppConfig, ModelProvider } from './types.js';
import { MODEL_PROVIDER } from './shared/constants.js';

dotenvConfig();

function getRequiredEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] ?? defaultValue;

  if (value === undefined) {
    throw new Error(`Environment variable ${name} is not set`);
  }

  return value;
}

function validateProvider(provider: string): ModelProvider {
  if (provider === MODEL_PROVIDER.ANTHROPIC) {
    return MODEL_PROVIDER.ANTHROPIC;
  }

  if (provider === MODEL_PROVIDER.OPENAI) {
    return MODEL_PROVIDER.OPENAI;
  }

  throw new Error(`Invalid provider: ${provider}`);
}

const rawProvider = process.env['MODEL_PROVIDER'] ?? MODEL_PROVIDER.ANTHROPIC;

export const config: AppConfig = {
  provider: validateProvider(rawProvider),
  anthropicApiKey: getRequiredEnvVar('ANTHROPIC_API_KEY', ''),
  openaiApiKey: getRequiredEnvVar('OPENAI_API_KEY', ''),
  anthropicModel: getRequiredEnvVar('ANTHROPIC_MODEL', 'claude-sonnet-4-6'),
  openaiModel: getRequiredEnvVar('OPENAI_MODEL', 'gpt-4o-mini'),
  openaiEmbeddingModel: getRequiredEnvVar('OPENAI_EMBEDDING_MODEL', 'text-embedding-3-small'),
  docsPath: getRequiredEnvVar('DOCS_PATH', './docs/sample-project'),
  dbPath: getRequiredEnvVar('DB_PATH', './data/vectors.db'),
  ragTopK: parseInt(getRequiredEnvVar('RAG_TOP_K', '5'), 10),
};

export const validateConfig = (config: AppConfig): void => {
  if (config.provider === MODEL_PROVIDER.ANTHROPIC && !config.anthropicApiKey) {
    throw new Error('ANTHROPIC_API_KEY is not set');
  }
  if (config.provider === MODEL_PROVIDER.OPENAI && !config.openaiApiKey) {
    throw new Error('OPENAI_API_KEY is not set');
  }
};
