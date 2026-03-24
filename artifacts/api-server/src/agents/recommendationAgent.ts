import { openai } from "@workspace/integrations-openai-ai-server";

export interface RecommendationResult {
  action: string;
  priority: string;
  steps: string[];
  rationale: string;
  timelineEstimate: string;
  successProbability: string;
}

export async function generateRecommendation(
  denialType: string,
  denialReason: string,
  rawDenialText: string,
  policyContext: string,
  relevantPolicies: string[]
): Promise<RecommendationResult> {
  const prompt = `You are a healthcare claims appeal specialist. Based on the denial analysis, recommend the best course of action.

Denial Type: ${denialType}
Denial Reason: ${denialReason}
Denial Text: ${rawDenialText}

Relevant Policy Context:
${policyContext}

Policy References: ${relevantPolicies.join(", ")}

Choose the best action from:
- File Appeal: Submit formal appeal with supporting documentation
- Request Peer-to-Peer Review: Schedule physician-to-physician review
- Obtain Prior Authorization: Get retroactive authorization
- Resubmit with Corrections: Fix coding or documentation errors
- Escalate to External Review: Request independent medical review
- Accept Denial: Denial appears valid based on policy
- Gather Additional Documentation: Collect more medical evidence

Respond in JSON:
{
  "action": "<best action>",
  "priority": "<urgent|high|medium|low>",
  "steps": ["<step 1>", "<step 2>", "<step 3>"],
  "rationale": "<Why this action is recommended>",
  "timelineEstimate": "<e.g. 30-60 days>",
  "successProbability": "<high|medium|low>"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as RecommendationResult;
  return parsed;
}
