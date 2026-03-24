import { pgTable, serial, text, real, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const claimsTable = pgTable("claims", {
  id: serial("id").primaryKey(),
  patientName: text("patient_name").notNull(),
  claimNumber: text("claim_number").notNull().unique(),
  denialReason: text("denial_reason").notNull(),
  serviceDate: text("service_date"),
  procedureCode: text("procedure_code"),
  diagnosisCode: text("diagnosis_code"),
  providerName: text("provider_name"),
  insurerName: text("insurer_name"),
  amountBilled: real("amount_billed"),
  rawDenialText: text("raw_denial_text").notNull(),
  status: text("status").notNull().default("pending"),
  denialType: text("denial_type"),
  recommendation: text("recommendation"),
  relevantPolicies: text("relevant_policies"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertClaimSchema = createInsertSchema(claimsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertClaim = z.infer<typeof insertClaimSchema>;
export type Claim = typeof claimsTable.$inferSelect;

export const policyChunksTable = pgTable("policy_chunks", {
  id: serial("id").primaryKey(),
  policyId: text("policy_id").notNull(),
  policyName: text("policy_name").notNull(),
  chunkText: text("chunk_text").notNull(),
  category: text("category").notNull(),
  embeddingJson: text("embedding_json"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type PolicyChunk = typeof policyChunksTable.$inferSelect;

export const agentRunsTable = pgTable("agent_runs", {
  id: serial("id").primaryKey(),
  claimId: integer("claim_id").notNull().references(() => claimsTable.id),
  agentName: text("agent_name").notNull(),
  inputText: text("input_text").notNull(),
  outputText: text("output_text").notNull(),
  reasoning: text("reasoning"),
  durationMs: real("duration_ms").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type AgentRun = typeof agentRunsTable.$inferSelect;
