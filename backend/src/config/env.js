import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../');
dotenv.config({ path: path.join(repoRoot, '.env') });
export const env = {
  port: Number(process.env.PORT || 8080),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
  pineconeApiKey: process.env.PINECONE_API_KEY || '',
  pineconeIndex: process.env.PINECONE_INDEX || 'haryana-sahayak',
  embedModel: process.env.EMBED_MODEL || 'multilingual-e5-large',
  topK: Number(process.env.TOP_K || 4),
  minScore: Number(process.env.MIN_SCORE || 0.78),
  rateLimitPerMin: Number(process.env.RATE_LIMIT_PER_MIN || 20),
  corpusConfigured: process.env.CORPUS_CONFIGURED === 'true',
};
