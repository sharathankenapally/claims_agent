import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { claimsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateClaimBody,
  GetClaimParams,
  ProcessClaimParams,
} from "@workspace/api-zod";
import { runClaimsPipeline } from "../../agents/pipeline.js";
import { loadSampleData } from "../../agents/sampleData.js";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const claims = await db.select().from(claimsTable).orderBy(claimsTable.createdAt);
    const mapped = claims.map((c) => ({
      ...c,
      amountBilled: c.amountBilled ?? null,
      serviceDate: c.serviceDate ?? null,
      procedureCode: c.procedureCode ?? null,
      diagnosisCode: c.diagnosisCode ?? null,
      providerName: c.providerName ?? null,
      insurerName: c.insurerName ?? null,
      denialType: c.denialType ?? null,
      recommendation: c.recommendation ?? null,
      relevantPolicies: c.relevantPolicies ? JSON.parse(c.relevantPolicies) : null,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error({ err }, "Error listing claims");
    res.status(500).json({ error: "Failed to list claims" });
  }
});

router.post("/", async (req, res) => {
  const parsed = CreateClaimBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error });
    return;
  }

  try {
    const [claim] = await db.insert(claimsTable).values(parsed.data).returning();
    res.status(201).json({
      ...claim,
      amountBilled: claim.amountBilled ?? null,
      serviceDate: claim.serviceDate ?? null,
      procedureCode: claim.procedureCode ?? null,
      diagnosisCode: claim.diagnosisCode ?? null,
      providerName: claim.providerName ?? null,
      insurerName: claim.insurerName ?? null,
      denialType: claim.denialType ?? null,
      recommendation: claim.recommendation ?? null,
      relevantPolicies: null,
      createdAt: claim.createdAt.toISOString(),
      updatedAt: claim.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error creating claim");
    res.status(500).json({ error: "Failed to create claim" });
  }
});

router.get("/:id", async (req, res) => {
  const parsed = GetClaimParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid claim ID" });
    return;
  }

  try {
    const [claim] = await db.select().from(claimsTable).where(eq(claimsTable.id, parsed.data.id));
    if (!claim) {
      res.status(404).json({ error: "Claim not found" });
      return;
    }
    res.json({
      ...claim,
      amountBilled: claim.amountBilled ?? null,
      serviceDate: claim.serviceDate ?? null,
      procedureCode: claim.procedureCode ?? null,
      diagnosisCode: claim.diagnosisCode ?? null,
      providerName: claim.providerName ?? null,
      insurerName: claim.insurerName ?? null,
      denialType: claim.denialType ?? null,
      recommendation: claim.recommendation ?? null,
      relevantPolicies: claim.relevantPolicies ? JSON.parse(claim.relevantPolicies) : null,
      createdAt: claim.createdAt.toISOString(),
      updatedAt: claim.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching claim");
    res.status(500).json({ error: "Failed to fetch claim" });
  }
});

router.post("/:id/process", async (req, res) => {
  const parsed = ProcessClaimParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid claim ID" });
    return;
  }

  try {
    const result = await runClaimsPipeline(parsed.data.id, req.log);
    res.json({
      claim: {
        ...result.claim,
        amountBilled: result.claim.amountBilled ?? null,
        serviceDate: result.claim.serviceDate ?? null,
        procedureCode: result.claim.procedureCode ?? null,
        diagnosisCode: result.claim.diagnosisCode ?? null,
        providerName: result.claim.providerName ?? null,
        insurerName: result.claim.insurerName ?? null,
        denialType: result.claim.denialType ?? null,
        recommendation: result.claim.recommendation ?? null,
        relevantPolicies: result.claim.relevantPolicies ? JSON.parse(result.claim.relevantPolicies) : null,
        createdAt: result.claim.createdAt.toISOString(),
        updatedAt: result.claim.updatedAt.toISOString(),
      },
      steps: result.steps,
      totalDurationMs: result.totalDurationMs,
    });
  } catch (err) {
    req.log.error({ err }, "Error processing claim pipeline");
    res.status(500).json({ error: "Pipeline failed" });
  }
});

router.post("/samples/load", async (req, res) => {
  try {
    const result = await loadSampleData();
    res.json({ message: "Sample data loaded successfully", claimsLoaded: result.claimsLoaded });
  } catch (err) {
    req.log.error({ err }, "Error loading sample data");
    res.status(500).json({ error: "Failed to load sample data" });
  }
});

export default router;
