import app from './app.js';
import { env } from './config/env.js';

if (!env.groqApiKey) console.warn('Warning: GROQ_API_KEY is not set.');
if (!env.pineconeApiKey) console.warn('Warning: PINECONE_API_KEY is not set.');

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Haryana Sahayak API listening on ${env.port}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
