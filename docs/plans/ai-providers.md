# Plan: AI providers (ChatGPT, Claude, Gemini, DeepSeek) behind one gateway

Status: **draft, not started.** Decisions 1 to 6 need an answer before task A1. Nothing here is built beyond the Gemini suggestions and translation that exist today.

## Goal

Editors get AI help (headline and standfirst suggestions, translation, and the other use cases in `ai.use_case.*`) from any of four providers: OpenAI (ChatGPT), Anthropic (Claude), Google (Gemini) and DeepSeek. An operator picks the provider and model for each use case in the newsroom, sets a monthly budget per use case, and every call is recorded. Business code never calls a provider directly (doc 11).

## Current state (checked in the code)

- `apps/api/src/ai/gemini.service.ts` calls Gemini directly. It is the only provider, its key is `GEMINI_API_KEY` and its model is `GEMINI_MODEL` (both in `packages/config`).
- `ai.controller.ts` serves `POST /ai/news-suggest` and `POST /ai/news-translate`, behind `ai.assist` (gated in R6). Each call writes an audit row with the model name, but no token count or cost.
- Six `ai.use_case.*` rows exist (provider `gemini`, model null, monthly budget 0). Nothing reads them, and they are not editable (runtime-configuration plan, R3).
- The provider settings in `packages/contracts` are a free string, so a new provider needs no schema change to store its name.
- Doc 11 describes the target: a gateway that takes a use case, a policy and a model alias, adapters behind it, and a provenance record per call. Not built.

## Decisions (need an answer before A1)

1. **Which providers at launch.** Recommended: all four, but only the ones with a key set are offered in the newsroom. A provider with no key never appears.
2. **Client code.** Recommended: plain HTTPS calls with `fetch` for each provider, as the Gemini service does now. No SDK dependencies, so the supply-chain surface stays small and the adapters are easy to test with recorded responses. The alternative is each vendor's official SDK, which is less code to write but four more dependencies to scan and keep current.
3. **Default provider and model per use case.** Recommended: Gemini stays the default for every use case, so nothing changes until an operator picks another. Model names are configuration, not code, because they change often. Each adapter must be checked against the provider's current documentation when built.
4. **Data sent outside.** Editorial text goes to the chosen provider. DeepSeek's service is operated from China, and the terms and data location differ from the others. Recommended: each provider has an allow flag in configuration (`ai.provider.<name>`, off by default for DeepSeek until legal review). This needs a legal decision before DeepSeek is switched on for real news text.
5. **Budget and cost.** Recommended: prices per model are a configuration row (editable, because prices change), cost is estimated from the token counts the provider returns, and a call is refused once the month's estimated spend for its use case reaches the budget. A budget of zero keeps a use case off, as now.
6. **Keys.** Recommended: four secrets (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`), owned by the API only, added to `SERVICE_SECRETS` for the API and to the env matrix. A worker never holds them.

## Out of scope (first release)

- Streaming responses, tool calling, image generation, and fine-tuned models.
- Automatic provider failover. An operator switches the provider; the gateway does not guess.
- Publishing AI output without an editor's review. Nothing the model writes is saved unless an editor accepts it, as today.

## Design

- **Adapter interface:** `complete({ model, system, user, schema, maxOutputTokens, timeoutMs })` returns `{ text, inputTokens, outputTokens }`. Each adapter maps the JSON schema to its provider's structured-output option and maps the provider's errors to one set of reasons (`ai_error`, `ai_unreachable`, `ai_bad_output`, `ai_not_configured`, `ai_disabled`, `ai_over_budget`), which the existing responses already use.
- **Gateway:** `AiGateway.run(useCase, input)` does, in order: check `ai.assist`; read the use case's provider, model and budget from `configuration`; check the provider's allow flag and key; check the month's estimated spend; build the prompt from the use-case template; call the adapter with a timeout; validate the output with the existing zod checks; record the call; return the result. The existing `GeminiService` logic (prompts, cleaning, validation) moves into the gateway unchanged.
- **Record:** a table `ai_call` (use case, provider, model, prompt version, input and output hashes, input and output tokens, cost estimate, latency, outcome, actor, request id, created at). The text is not stored, as today. Spend for the budget is the sum of `cost_estimate` for the month.
- **Config:** `ai.use_case.<case>` gains a `provider` enum (from the four names) and `model`. A new `ai.price.<model>` row per model. Both are editable on the Configuration screen once R5 is extended to them.
- **Newsroom:** the suggestion and translation panels show which provider and model answered, and why a call was refused when it was.

## Ordering and ownership

Critical (Claude, one at a time on `main`): the migration for `ai_call`, the contracts for the configuration keys, the secrets in the config package, the gateway and the budget check, and the audit writes. Normal (Codex, if available; otherwise Claude): each adapter with recorded responses, and the newsroom panels.

- **A0 (Claude):** answer decisions 1 to 6; write ADR-069 for the gateway and its adapters (ADR-067 is runtime configuration, ADR-068 is social distribution).
- **A1 (Claude, alone):** migration `ai_call`, with Down.
- **A2 (Claude):** contracts (provider enum, model, price rows, allow flags) and config entries for four keys. Must pass before the rest.
- **A3 (Claude):** gateway, budget check, `ai_call` writes, and the Gemini adapter moved behind it. The existing AI tests must still pass unchanged.
- **A4:** OpenAI adapter. **A5:** Anthropic adapter. **A6:** DeepSeek adapter. Each with recorded responses, its error mapping, and a refusal test for a missing key.
- **A7 (Claude):** budget and allow-flag refusals end to end; the Configuration screen extended to providers, models, prices and budgets.
- **A8:** newsroom panels show the provider and model that answered. Then `docs/22`, doc 11 and the env matrix.

## Verification

- Each adapter against recorded responses, with no network in tests: text, token counts, a refused request, a malformed answer and a timeout.
- Gateway tests: the flag off, no key, the allow flag off, over budget, and a success that writes exactly one `ai_call` row and one audit row.
- A manual check, once, with a real key for each provider the operator turns on, on a non-production database. Recorded in `docs/plans/ai-providers/results/`.
- `pnpm check` before any merge.

## Risks

- **Prompt injection from news text.** Already handled: the text is data, and the output is validated before it is used. Each adapter must keep that wording.
- **Cost overrun.** Mitigated by the budget check, which counts estimated spend, not provider invoices. Estimates can be wrong; check the monthly invoices against `ai_call` once a month.
- **Model deprecation.** A provider can retire a model name. The gateway then refuses with `ai_error`, and the operator changes the model in configuration.
- **Third-party data processing.** Editorial text leaves the company. This needs a privacy and legal review per provider (decision 4), which the code cannot settle.
