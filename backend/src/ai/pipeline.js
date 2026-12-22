import { normalize } from "./normalize.js";
import { generate, checkCitations, NO_ANSWER } from "./answer.js";
import { maskPii } from "../utils/pii.js";
import { env } from "../config/env.js";
const REFUSALS = {
  hi: "मुझे इस बारे में पक्की जानकारी नहीं मिली। कृपया अपनी तहसील या सरल केंद्र पर पूछें।",
  ha: "इसकी पक्की जानकारी मेरे पास नहीं है। अपनी तहसील या सरल केंद्र में पूछ ल्यो।",
  en: "I could not find verified information about this. Please check with your tehsil office or Saral Kendra.",
};
const OUT_OF_SCOPE = {
  hi: "मैं सिर्फ़ हरियाणा के ज़मीन रिकॉर्ड, राशन कार्ड और सरकारी योजनाओं के बारे में मदद कर सकता हूँ।",
  ha: "मैं हरियाणा की ज़मीन के रिकॉर्ड, राशन कार्ड और सरकारी योजनाओं में ही मदद कर सकूँ हूँ।",
  en: "I can only help with Haryana land records, ration cards, and government schemes.",
};
const result = (status, answer, start, extra = {}) => ({
  status,
  answer,
  citations: [],
  confidence: null,
  latencyMs: Date.now() - start,
  ...extra,
});
export async function ask(query, retriever, llm, language = "hi") {
  const start = Date.now();
  const safe = maskPii(query).slice(0, 500);
  const n = await normalize(safe, llm, language);
  if (n.needsClarification)
    return result("clarify", n.clarifyingQuestion, start, { topic: n.topic });
  if (n.topic === "other")
    return result("refused", OUT_OF_SCOPE[language], start, {
      reason: "out_of_scope",
      topic: n.topic,
    });
  const hits = (
    await retriever.search(`${n.queryHi} ${n.queryEn}`.trim(), n.topic)
  ).filter((h) => h.score >= env.minScore);
  if (!hits.length)
    return result("refused", REFUSALS[language], start, {
      reason: "low_retrieval_confidence",
      topic: n.topic,
    });
  const questionForAnswer =
    language === "en" ? n.queryEn || safe : safe || n.queryHi;
  const answer = await generate(questionForAnswer, hits, llm, language);
  const isNoAnswer = new RegExp(`^${NO_ANSWER}\\b`).test(answer);
  const { valid, invalid } = checkCitations(answer, hits.length);
  if (isNoAnswer || !valid.length || invalid.length)
    return result("refused", REFUSALS[language], start, {
      reason: isNoAnswer ? "model_no_answer" : "citation_check_failed",
      topic: n.topic,
    });
  const citations = valid.map((i) => ({
    n: i,
    title: hits[i - 1].title,
    url: hits[i - 1].url,
    collected: String(hits[i - 1].fetchedAt).slice(0, 10),
    verifiedOn: hits[i - 1].verifiedOn || "",
  }));
  return result("answered", answer, start, {
    topic: n.topic,
    citations,
    confidence: Number(hits[0].score.toFixed(3)),
  });
}
