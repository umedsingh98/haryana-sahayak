import { NORMALIZE_SYSTEM } from './prompts.js';
const topics = new Set(['land_records', 'ration_card', 'schemes', 'other']);
function parseJsonObject(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {}
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        try {
          const candidate = JSON.parse(cleaned.slice(start, i + 1));
          if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) return candidate;
        } catch {}
        start = -1;
      }
    }
  }
  return null;
}
function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.trim().toLowerCase() === 'true';
  return false;
}
export async function normalize(query, llm, language = 'hi') {
  const raw = await llm(
    NORMALIZE_SYSTEM,
    `<query_json>${JSON.stringify(query).replace(/</g, '\\u003c')}</query_json>`,
    800,
  );
  const d = parseJsonObject(raw);
  if (!d) {
    console.warn('normalizer received malformed JSON; failing closed to topic=other');
  }
  const safeData = d || {};
  const topic = topics.has(safeData.topic) ? safeData.topic : 'other';
  const clarificationFields = {
    hi: 'clarifying_question_hi',
    ha: 'clarifying_question_ha',
    en: 'clarifying_question_en',
  };
  const clarificationFallbacks = {
    hi: 'कृपया अपने सवाल के बारे में थोड़ा और बताएं।',
    ha: 'अपणे सवाल के बारे में थोड़ा और बताओ।',
    en: 'Could you share a little more detail about your question?',
  };
  const localizedClarification = safeData[clarificationFields[language]] || '';
  const clarifyingQuestion = String(
    localizedClarification || clarificationFallbacks[language] || clarificationFallbacks.en,
  );
  return {
    queryHi: String(safeData.query_hi || query),
    queryEn: String(safeData.query_en || ''),
    topic,
    needsClarification: parseBoolean(safeData.needs_clarification),
    clarifyingQuestion,
  };
}
