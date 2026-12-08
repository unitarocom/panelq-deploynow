import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/=\r\n]+)$/;

function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
      && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

function hasVisionConfig() {
  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS
      || (
        process.env.GOOGLE_CLOUD_PROJECT_ID
        && process.env.GOOGLE_CLOUD_CLIENT_EMAIL
        && process.env.GOOGLE_CLOUD_PRIVATE_KEY
      ),
  );
}

function decodeImage(dataUrl: unknown) {
  if (typeof dataUrl !== "string" || dataUrl.length > MAX_IMAGE_BYTES * 1.5) {
    return null;
  }
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  return bytes.length <= MAX_IMAGE_BYTES ? bytes : null;
}

function toCandidates(text: string) {
  return [...new Set(
    text
      .split(/\r?\n/)
      .map((candidate) => candidate.trim())
      .filter(Boolean),
  )].slice(0, 8);
}

export async function POST(request: Request) {
  if (!hasSupabaseConfig() || !hasVisionConfig()) {
    return NextResponse.json(
      { error: "OCR is not configured" },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const image = decodeImage(
    typeof body === "object" && body !== null && "imageDataUrl" in body
      ? body.imageDataUrl
      : null,
  );
  if (!image) {
    return NextResponse.json(
      { error: "A PNG, JPEG, or WebP image up to 3 MB is required" },
      { status: 400 },
    );
  }

  try {
    const vision = await import("@google-cloud/vision");
    const privateKey = process.env.GOOGLE_CLOUD_PRIVATE_KEY?.replace(/\\n/g, "\n");
    const client = new vision.ImageAnnotatorClient(
      process.env.GOOGLE_CLOUD_CLIENT_EMAIL && privateKey
        ? {
            projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
            credentials: {
              client_email: process.env.GOOGLE_CLOUD_CLIENT_EMAIL,
              private_key: privateKey,
            },
          }
        : undefined,
    );
    const [result] = await client.documentTextDetection({
      image: { content: image },
      imageContext: { languageHints: ["ja", "en"] },
    });
    const text = result.fullTextAnnotation?.text?.trim()
      ?? result.textAnnotations?.[0]?.description?.trim()
      ?? "";

    return NextResponse.json({ text, candidates: toCandidates(text) });
  } catch (error) {
    console.error("Google Cloud Vision OCR failed", error);
    return NextResponse.json({ error: "OCR request failed" }, { status: 502 });
  }
}
