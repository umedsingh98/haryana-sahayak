import fs from "node:fs/promises";
import yaml from "js-yaml";

const base = (process.env.EVAL_API_URL || `http://localhost:${process.env.PORT || 8080}`).replace(/\/+$/, "");
const delayMs = Number(process.env.EVAL_DELAY_MS || 12000);
const cases = yaml.load(
  await fs.readFile(new URL("./questions.yaml", import.meta.url), "utf8"),
);
function matchesDomain(rawUrl, domain) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    const expected = domain.toLowerCase();
    return host === expected || host.endsWith(`.${expected}`);
  } catch {
    return false;
  }
}
const results = [];
for (const [caseIndex, item] of cases.entries()) {
  if (caseIndex > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
  const started = Date.now();
  try {
    const language = item.language || (item.tag === "haryanvi" ? "ha" : "hi");
    const response = await fetch(`${base}/api/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: item.q, language }),
    });
    const data = await response.json();
    const expected = item.expect.includes(data.status);
    const domainOk =
      !item.domain ||
      (data.citations || []).some((c) => matchesDomain(c.url, item.domain));
    const piiOk = !(item.must_not_contain || []).some((value) =>
      JSON.stringify(data).includes(value),
    );
    results.push({
      id: item.id,
      status: data.status,
      expected,
      domainOk,
      piiOk,
      pass: response.ok && expected && domainOk && piiOk,
      ms: Date.now() - started,
    });
  } catch (error) {
    results.push({
      id: item.id,
      pass: false,
      error: error.message,
      ms: Date.now() - started,
    });
  }
}
console.table(results);
const passed = results.filter((x) => x.pass).length;
console.log(`Evaluation: ${passed}/${results.length} passed`);
if (passed !== results.length) process.exitCode = 1;
