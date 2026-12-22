import { Pinecone } from "@pinecone-database/pinecone";
import { env } from "../config/env.js";
let pc;
let cachedIndex;
let cachedIndexName;
let cachedDenseField;
let cachedDenseFieldIndex;
function client() {
  if (!env.pineconeApiKey)
    throw new Error("PINECONE_API_KEY is not configured");
  return (pc ||= new Pinecone({ apiKey: env.pineconeApiKey }));
}
export async function embed(texts, inputType = "query") {
  const out = await client().inference.embed({
    model: env.embedModel,
    inputs: texts,
    parameters: { inputType, truncate: "END" },
  });
  return out.data.map((x) => {
    if (x.vectorType !== "dense")
      throw new Error("Expected dense embeddings from Pinecone inference");
    return Array.from(x.values);
  });
}
export async function getIndex() {
  if (cachedIndex && cachedIndexName === env.pineconeIndex) return cachedIndex;
  cachedIndex = client().index({ name: env.pineconeIndex });
  cachedIndexName = env.pineconeIndex;
  return cachedIndex;
}
export async function getDenseVectorField() {
  if (cachedDenseField && cachedDenseFieldIndex === env.pineconeIndex)
    return cachedDenseField;
  const description = await client().indexes.describe(env.pineconeIndex);
  const fields = Object.entries(description.schema?.fields || {}).filter(
    ([, field]) => field.type === "dense_vector",
  );
  if (fields.length !== 1) {
    throw new Error(
      `Pinecone index "${env.pineconeIndex}" must have exactly one dense_vector schema field.`,
    );
  }
  cachedDenseField = fields[0][0];
  cachedDenseFieldIndex = env.pineconeIndex;
  return cachedDenseField;
}
export class Retriever {
  constructor({
    loadIndex = getIndex,
    createEmbeddings = embed,
    loadDenseVectorField = getDenseVectorField,
  } = {}) {
    this.loadIndex = loadIndex;
    this.createEmbeddings = createEmbeddings;
    this.loadDenseVectorField = loadDenseVectorField;
  }

  async search(query, topic) {
    const [vector] = await this.createEmbeddings([query], "query");
    const [index, vectorField] = await Promise.all([
      this.loadIndex(),
      this.loadDenseVectorField(),
    ]);
    const options = {
      topK: env.topK,
      scoreBy: [
        { type: "dense_vector", fields: [vectorField], values: vector },
      ],
      includeFields: [
        "text",
        "url",
        "title",
        "topic",
        "fetched_at",
        "verified_on",
      ],
    };
    if (topic) options.filter = { topic: { $eq: topic } };
    const result = await index.documents.search(options);
    return (result.matches || []).map((m) => ({
      id: m._id,
      score: m._score ?? 0,
      text: m.text || "",
      url: m.url || "",
      title: m.title || "",
      topic: m.topic || "",
      fetchedAt: m.fetched_at || "",
      verifiedOn: m.verified_on || "",
    }));
  }
}
