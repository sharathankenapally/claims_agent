import { openai } from "@workspace/integrations-openai-ai-server";
import { db } from "@workspace/db";
import { policyChunksTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface RetrievalResult {
  relevantPolicies: string[];
  policyContext: string;
  reasoning: string;
}

export async function retrieveRelevantPolicies(
  denialType: string,
  rawDenialText: string,
  denialReason: string
): Promise<RetrievalResult> {
  const allChunks = await db.select().from(policyChunksTable).limit(50);

  if (allChunks.length === 0) {
    return {
      relevantPolicies: [],
      policyContext: "No policy data available.",
      reasoning: "No policy documents have been loaded into the system.",
    };
  }

  const chunksText = allChunks
    .map((c) => `[${c.policyId}] ${c.policyName} (${c.category}):\n${c.chunkText}`)
    .join("\n\n---\n\n");

  const prompt = `You are a healthcare insurance policy expert. Given a denied claim, identify the most relevant policy sections.

Denial Type: ${denialType}
Denial Reason: ${denialReason}
Denial Text: ${rawDenialText}

Available Policy Sections:
${chunksText}

Identify 2-4 policy sections most relevant to this denial. Respond in JSON:
{
  "relevantPolicies": ["<policy_id1>: <brief description>", "<policy_id2>: <brief description>"],
  "policyContext": "<Summary of relevant policy language and how it applies to this denial>",
  "reasoning": "<Explanation of why these policies are relevant>"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as RetrievalResult;
  return parsed;
}
