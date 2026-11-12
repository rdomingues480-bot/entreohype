import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createLovableAiGatewayRunIdFetch } from "./run-id.server.ts";

export const GATEWAY_BASE = "https://ai.gateway.lovable.dev/v1";

/** OpenAI models through the Responses API. Create one per request. */
export function createResponsesProvider(apiKey: string, initialRunId?: string) {
  const runIdFetch = createLovableAiGatewayRunIdFetch(initialRunId);
  const provider = createOpenAI({
    baseURL: GATEWAY_BASE,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  return { provider, getRunId: runIdFetch.getRunId };
}

/** Gemini on Chat Completions with Google Search grounding added to every request. */
export function createGoogleSearchProvider(apiKey: string, initialRunId?: string) {
  const runIdFetch = createLovableAiGatewayRunIdFetch(initialRunId);
  const provider = createOpenAICompatible({
    name: "lovable",
    baseURL: GATEWAY_BASE,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: (input, init) => {
      const body = JSON.parse(String(init?.body));
      body.tools = [...(body.tools ?? []), { type: "google_search" }];
      return runIdFetch.fetch(input, { ...init, body: JSON.stringify(body) });
    },
  });
  return { provider, getRunId: runIdFetch.getRunId };
}
