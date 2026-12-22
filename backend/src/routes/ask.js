import { Router } from 'express'; import { z } from 'zod';
import { ask } from '../ai/pipeline.js'; import { complete } from '../services/llm.js'; import { Retriever } from '../services/pinecone.js';
const router=Router();const schema=z.object({query:z.string().trim().min(2).max(500),language:z.enum(['hi','ha','en'])});let retriever;
const unavailable={
 hi:'सेवा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद कोशिश करें।',
 ha:'सेवा इस टैम चालू नहीं है। थोड़ी देर बाद फेर कोशिश करियो।',
 en:'The service is temporarily unavailable. Please try again shortly.',
};
router.post('/', async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ error: 'query and a supported language (hi, ha, en) are required' });
  }
  const { query, language } = parsed.data;
  try {
    retriever ||= new Retriever();
    const data = await ask(query, retriever, complete, language);
    res.json(data);
  } catch (error) {
    console.error('ask failed:', error.message);
    res.status(503).json({
      status: 'error',
      answer: unavailable[language],
      citations: [],
      reason: 'upstream_unavailable',
    });
  }
});
export default router;
