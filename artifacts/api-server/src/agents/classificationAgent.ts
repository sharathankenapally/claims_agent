import { openai } from "@workspace/integrations-openai-ai-server";

export interface ClassificationResult {
  denialType: string;
  confidence: string;
  reasoning: string;
}

const DENIAL_TYPES = [
  "Medical Necessity Denial",
  "Prior Authorization Required",
  "Out-of-Network Provider",
  "Duplicate Claim",
  "Coordination of Benefits",
  "Experimental/Investigational Procedure",
  "Coverage Exclusion",
  "Timely Filing Limit Exceeded",
  "Non-Covered Service",
  "Coding Error",
];

export async function classifyDenial(rawDenialText: string, denialReason: string): Promise<ClassificationResult> {
  const prompt = `You are a healthcare claims expert. Classify the following denied insurance claim into one of these denial types:

${DENIAL_TYPES.map((t, i) => `${i + 1}. ${t}`).join("\n")}

Denial Reason: ${denialReason}
Full Denial Text: ${rawDenialText}

Respond in JSON with this exact structure:
{
  "denialType": "<one of the types above>",
  "confidence": "<high|medium|low>",
  "reasoning": "<1-2 sentence explanation>"
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 512,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content) as ClassificationResult;
  return parsed;
}
