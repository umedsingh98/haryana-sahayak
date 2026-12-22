import { answerSystem } from "./prompts.js";
export const NO_ANSWER = "NO_ANSWER";
export function buildContext(hits) {
  return hits.map((h, i) => ({
    n: i + 1,
    title: h.title,
    collected: String(h.fetchedAt || "").slice(0, 10),
    text: h.text,
  }));
}
export async function generate(query, hits, llm, language = "hi") {
  const sources = JSON.stringify(buildContext(hits)).replace(/</g, "\\u003c");
  const question = JSON.stringify(query).replace(/</g, "\\u003c");
  return (
    await llm(
      answerSystem(language),
      `<sources_json>${sources}</sources_json>\n<question_json>${question}</question_json>`,
      1200,
    )
  ).trim();
}
export function checkCitations(answer, n) {
  const all = [];
  for (const m of answer.matchAll(/\[(\d+(?:\s*[,;]\s*\d+)*)\]/g)) {
    for (const part of m[1].split(/[,;]/)) {
      all.push(Number(part.trim()));
    }
  }
  return {
    valid: [...new Set(all.filter((x) => x >= 1 && x <= n))].sort(
      (a, b) => a - b,
    ),
    invalid: [...new Set(all.filter((x) => x < 1 || x > n))],
  };
}
