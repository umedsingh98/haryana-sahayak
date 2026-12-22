import { env } from "../config/env.js";

export async function complete(system, user, maxTokens = 600) {
  if (!env.groqApiKey) throw new Error("GROQ_API_KEY is not configured");

  const payload = {
    model: env.groqModel,
    max_tokens: maxTokens,
    temperature: 0.2,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (/gpt-oss/i.test(env.groqModel)) {
    payload.reasoning_effort = "low";
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.groqApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    },
  );

  if (!response.ok) {
    let detail = "";
    try {
      const errText = await response.text();
      if (errText) detail = `: ${errText.slice(0, 300)}`;
    } catch {}
    throw new Error(
      `Groq API request failed with status ${response.status}${detail}`,
    );
  }

  const result = await response.json();
  const choice = result.choices?.[0];
  const content = choice?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error(
      `Groq API response did not contain a text completion (finish_reason=${choice?.finish_reason || "unknown"})`,
    );
  }
  return content;
}
