// pages/api/parse-query.js
import OpenAI from "openai";
import Ajv from "ajv";
import { NextResponse } from "next/server";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const ajv = new Ajv({ allErrors: true, removeAdditional: true });

// JSON schema for the structured query
const schema = // querySchema.json
{
  "type": "object",
  "properties": {
    "intent": { "type": ["string","null"], "enum": ["buy","rent","invest","unknown", null] },
    "beds": { "type": ["integer","null"], "minimum": 0 },
    "budget_min": { "type": ["integer","null"], "minimum": 0 },
    "budget_max": { "type": ["integer","null"], "minimum": 0 },
    "area": { "type": ["string","null"] },
    "features": { "type": "array", "items": { "type": "string" } },
    "sort": { "type": ["string","null"], "enum": ["relevance","price_asc","price_desc","newest","closest", null] }
  },
  "required": ["intent","beds","budget_min","budget_max","area","features","sort"],
  "additionalProperties": false
};

const validate = ajv.compile(schema);

console.log('API route loaded'); // Add this line

export async function POST(req, res) {
  const body = await req.json();
  console.log('first', req.method, body)
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return NextResponse.json({ message: "method_not_allowed" }, { status: 405 });
  }

  const { text } = body ?? {};
  if (!text || typeof text !== "string") {
    return NextResponse.json({ error: "no_text" }, { status: 400 });
  }

  // Deterministic prompt — ask the model to ONLY return valid JSON
  const prompt = `
You are a strict parser. Convert the user's search text into JSON exactly matching this schema:
Keys: intent (buy|rent|invest|unknown), beds (integer|null), budget_min (integer|null), budget_max (integer|null), area (string|null), features (array of strings), sort (relevance|price_asc|price_desc|newest|closest|null).
Return ONLY valid JSON. Use null for unknown values and do not include any explanatory text.

User text: """${text}"""
`;

  try {
    // Call the OpenAI Chat / Completions endpoint (choose model available to your account)
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini", // swap for the deterministic model available to your account
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_tokens: 300
    });

    const raw = completion.choices?.[0]?.message?.content?.trim?.() ?? "";
    if (!raw) {
      return NextResponse.json({ error: "empty_model_response" }, { status: 502 });
    }

    // Try to robustly extract JSON (in case the model wraps text)
    const jsonTextMatch = raw.match(/\{[\s\S]*\}$/);
    const jsonText = jsonTextMatch ? jsonTextMatch[0] : raw;

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      // Attempt common fixes (convert single quotes to double, unquoted keys)
      const fixed = jsonText
        .replace(/([{\s,])([a-zA-Z0-9_]+)\s*:/g, '$1"$2":') // ensure keys are quoted
        .replace(/'/g, '"'); // single -> double quotes
      parsed = JSON.parse(fixed);
    }

    // Validate against schema
    const valid = validate(parsed);
    if (!valid) {
      console.warn("Parser validation failed", validate.errors, "raw model output:", raw);
      // Return the raw model output to help debugging/training, but don't rely on it in production
      return NextResponse.json({
        error: "parser_validation_failed",
        details: validate.errors,
        raw: raw
      }, { status: 422 });
    }

    // Success: return parsed JSON
    return NextResponse.json(parsed, { status: 200 });

  } catch (err) {
    console.error("parse-query error:", err?.message ?? err);
    // Try to give a helpful error to caller
    return NextResponse.json({ error: "llm_failed", message: err?.message ?? String(err) }, { status: 500 });
  }
}
