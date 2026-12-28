import { NextResponse } from "next/server";
import { z } from "zod";
import { workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Write at least 10 characters describing your workload.")
    .max(600, "Keep your description under 600 characters."),
});

const SYSTEM_PROMPT = `You extract cloud workload parameters from plain English for CloudWise.
Respond with ONLY a valid JSON object (no markdown fences, no commentary) using these exact keys:
{
  "users": integer (1 to 100000),
  "rps": array of exactly 24 non-negative numbers for hours 0..23 (0 to 5000),
  "storageGb": non-negative number (0 to 100000),
  "dataTransferGb": non-negative number (0 to 100000),
  "needsOsControl": boolean,
  "dataMustStayOnCampus": boolean,
  "sharedCompliance": boolean
}
If a value is not mentioned, choose a reasonable realistic estimate.`;

function extractJsonObject(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output.");
  }
  return JSON.parse(raw.slice(start, end + 1));
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsedRequest = requestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: parsedRequest.error.issues[0]?.message ?? "Invalid description." },
      { status: 400 }
    );
  }

  const token = process.env.HF_API_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        configured: false,
        error:
          "Optional AI auto-fill is not configured. Add a free HF_API_TOKEN (no card required) to .env.local or Vercel Environment Variables. You can still use the form and templates normally.",
      },
      { status: 503 }
    );
  }

  const model = process.env.HF_MODEL || "meta-llama/Llama-3.1-8B-Instruct";

  try {
    const hfResponse = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 450,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: parsedRequest.data.description },
          ],
        }),
      }
    );

    if (!hfResponse.ok) {
      return NextResponse.json(
        {
          error: `Hugging Face API returned HTTP ${hfResponse.status}. Check HF_API_TOKEN or try again shortly.`,
        },
        { status: 502 }
      );
    }

    const data = await hfResponse.json();
    const content: string | undefined = data?.choices?.[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "The AI model returned an empty response." },
        { status: 502 }
      );
    }

    const extracted = extractJsonObject(content);
    const validated = workloadSchema.safeParse(extracted);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            "The AI output did not match the workload format. Try adding more detail (users, traffic, storage).",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ workload: validated.data });
  } catch (error) {
    console.error("POST /api/parse-workload failed:", error);
    return NextResponse.json(
      { error: "Could not parse workload from AI response. Please fill the form manually." },
      { status: 502 }
    );
  }
}
