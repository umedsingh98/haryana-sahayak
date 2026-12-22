# Eligibility-rule scaffolding (not active in this migration)

The original Python project included deterministic eligibility-rule examples, but it did not wire them into the citizen-answer pipeline and the supplied folder contained no verified rules. This folder is retained as design scaffolding only. The Express API does not expose an eligibility endpoint and the assistant does not determine eligibility.

If eligibility checking is added later, each rule must be reviewed against an official notification and carry `status: verified`, `source_url`, and `verified_on`. Implement deterministic evaluation and tests; never let the LLM decide eligibility.
