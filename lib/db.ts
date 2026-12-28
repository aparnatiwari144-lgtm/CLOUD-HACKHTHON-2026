// Neon Postgres database helper using plain parameterized SQL.
// Stateless: reads DATABASE_URL per call with zero in-memory caching.

import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import type {
  CostEstimate,
  RecommendationResult,
  SavedScenario,
  ScenarioSummary,
  WorkloadInput,
} from "./types";

export class DatabaseConfigError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add it to .env.local or Vercel Environment Variables and run schema.sql in Neon."
    );
    this.name = "DatabaseConfigError";
  }
}

function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new DatabaseConfigError();
  }
  return neon(databaseUrl);
}

/** Generates a random, hard-to-guess 16-character URL-safe scenario ID. */
export function generateScenarioId(): string {
  return randomBytes(12).toString("base64url");
}

interface ScenarioRow {
  id: string;
  title: string;
  workload: WorkloadInput;
  estimate: CostEstimate;
  recommendation: RecommendationResult;
  created_at: string | Date;
}

function mapRow(row: ScenarioRow): SavedScenario {
  return {
    id: row.id,
    title: row.title,
    workload: row.workload,
    estimate: row.estimate,
    recommendation: row.recommendation,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function insertScenario(
  id: string,
  title: string,
  workload: WorkloadInput,
  estimate: CostEstimate,
  recommendation: RecommendationResult
): Promise<SavedScenario> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO scenarios (id, title, workload, estimate, recommendation)
    VALUES (
      ${id},
      ${title},
      ${JSON.stringify(workload)}::jsonb,
      ${JSON.stringify(estimate)}::jsonb,
      ${JSON.stringify(recommendation)}::jsonb
    )
    RETURNING id, title, workload, estimate, recommendation, created_at
  `) as ScenarioRow[];

  return mapRow(rows[0]);
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, title, workload, estimate, recommendation, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `) as ScenarioRow[];

  if (rows.length === 0) return null;
  return mapRow(rows[0]);
}

export async function listRecentScenarios(limit = 50): Promise<ScenarioSummary[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, title, workload, estimate, recommendation, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as ScenarioRow[];

  return rows.map((row) => {
    const e = row.estimate;
    const cheapestTotal = Math.min(
      e.cheapestOnDemandIaas.total,
      e.cheapestReservedIaas.total,
      e.paas.total,
      e.saas.total,
      e.onPremise.total
    );

    return {
      id: row.id,
      title: row.title,
      users: row.workload.users,
      serviceModel: row.recommendation.service.model,
      deploymentModel: row.recommendation.deployment.model,
      cheapestTotal,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    };
  });
}
