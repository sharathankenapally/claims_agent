import { classifyDenial } from "./classificationAgent.js";
import { retrieveRelevantPolicies } from "./retrievalAgent.js";
import { generateRecommendation } from "./recommendationAgent.js";
import { db } from "@workspace/db";
import { claimsTable, agentRunsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Logger } from "pino";

export interface AgentStep {
  agentName: string;
  input: string;
  output: string;
  reasoning: string | null;
  durationMs: number;
}

export interface PipelineResult {
  claim: typeof claimsTable.$inferSelect;
  steps: AgentStep[];
  totalDurationMs: number;
}

export async function runClaimsPipeline(claimId: number, log: Logger): Promise<PipelineResult> {
  const pipelineStart = Date.now();
  const steps: AgentStep[] = [];

  const [claim] = await db.select().from(claimsTable).where(eq(claimsTable.id, claimId));
  if (!claim) throw new Error(`Claim ${claimId} not found`);

  await db.update(claimsTable).set({ status: "processing" }).where(eq(claimsTable.id, claimId));

  try {
    // Step 1: Classification
    log.info({ claimId }, "Running classification agent");
    const step1Start = Date.now();
    const classification = await classifyDenial(claim.rawDenialText, claim.denialReason);
    const step1Duration = Date.now() - step1Start;

    const step1: AgentStep = {
      agentName: "Classification Agent",
      input: `Denial Reason: ${claim.denialReason}\nDenial Text: ${claim.rawDenialText}`,
      output: `Denial Type: ${classification.denialType} (Confidence: ${classification.confidence})`,
      reasoning: classification.reasoning,
      durationMs: step1Duration,
    };
    steps.push(step1);
    await db.insert(agentRunsTable).values({
      claimId,
      agentName: step1.agentName,
      inputText: step1.input,
      outputText: step1.output,
      reasoning: step1.reasoning,
      durationMs: step1.durationMs,
    });

    // Step 2: Retrieval
    log.info({ claimId }, "Running retrieval agent");
    const step2Start = Date.now();
    const retrieval = await retrieveRelevantPolicies(
      classification.denialType,
      claim.rawDenialText,
      claim.denialReason
    );
    const step2Duration = Date.now() - step2Start;

    const step2: AgentStep = {
      agentName: "Retrieval Agent",
      input: `Denial Type: ${classification.denialType}\nClaim Context: ${claim.denialReason}`,
      output: `Found ${retrieval.relevantPolicies.length} relevant policies:\n${retrieval.relevantPolicies.join("\n")}`,
      reasoning: retrieval.reasoning,
      durationMs: step2Duration,
    };
    steps.push(step2);
    await db.insert(agentRunsTable).values({
      claimId,
      agentName: step2.agentName,
      inputText: step2.input,
      outputText: step2.output,
      reasoning: step2.reasoning,
      durationMs: step2.durationMs,
    });

    // Step 3: Recommendation
    log.info({ claimId }, "Running recommendation agent");
    const step3Start = Date.now();
    const recommendation = await generateRecommendation(
      classification.denialType,
      claim.denialReason,
      claim.rawDenialText,
      retrieval.policyContext,
      retrieval.relevantPolicies
    );
    const step3Duration = Date.now() - step3Start;

    const recommendationSummary = `Action: ${recommendation.action} | Priority: ${recommendation.priority} | Success Probability: ${recommendation.successProbability}\n\nSteps:\n${recommendation.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nTimeline: ${recommendation.timelineEstimate}`;

    const step3: AgentStep = {
      agentName: "Recommendation Agent",
      input: `Denial Type: ${classification.denialType}\nPolicy Context: ${retrieval.policyContext.slice(0, 200)}...`,
      output: recommendationSummary,
      reasoning: recommendation.rationale,
      durationMs: step3Duration,
    };
    steps.push(step3);
    await db.insert(agentRunsTable).values({
      claimId,
      agentName: step3.agentName,
      inputText: step3.input,
      outputText: step3.output,
      reasoning: step3.reasoning,
      durationMs: step3.durationMs,
    });

    const updatedClaim = await db
      .update(claimsTable)
      .set({
        status: "completed",
        denialType: classification.denialType,
        recommendation: recommendationSummary,
        relevantPolicies: JSON.stringify(retrieval.relevantPolicies),
        updatedAt: new Date(),
      })
      .where(eq(claimsTable.id, claimId))
      .returning();

    return {
      claim: updatedClaim[0],
      steps,
      totalDurationMs: Date.now() - pipelineStart,
    };
  } catch (err) {
    await db.update(claimsTable).set({ status: "failed", updatedAt: new Date() }).where(eq(claimsTable.id, claimId));
    throw err;
  }
}
