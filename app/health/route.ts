import { NextResponse } from "next/server";

// Always compute fresh values on every request (never cache at build time).
export const dynamic = "force-dynamic";

export async function GET() {
  const fullSha = process.env.VERCEL_GIT_COMMIT_SHA;
  const shortCommit = fullSha ? fullSha.slice(0, 7) : "local";

  return NextResponse.json({
    roll_no: process.env.ROLL_NO ?? null,
    problem: 2,
    commit: shortCommit,
  });
}
