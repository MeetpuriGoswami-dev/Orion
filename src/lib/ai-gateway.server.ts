// AI Gateway — Gemini 2.5 Flash only
// Embeddings: gemini-embedding-exp-03-07 (768-dim)
// Generation: gemini-2.5-flash

function getGeminiKey(): string {
  let key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (key) {
    key = key.replace(/^["']|["']$/g, '');
  }
  if (!key || key === "YOUR_GOOGLE_GEMINI_API_KEY_FROM_AI_STUDIO") {
    throw new Error("Missing GEMINI_API_KEY in .env file.");
  }
  return key;
}

export async function embed(input: string): Promise<number[]> {
  const key = getGeminiKey();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      model: "models/gemini-embedding-2",
      content: {
        parts: [{ text: input.slice(0, 8000) }],
      },
      outputDimensionality: 1536,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini embedding failed ${res.status}: ${errText}`);
  }
  const json = (await res.json()) as { embedding: { values: number[] } };
  return json.embedding.values;
}

export async function chatJSON<T>(opts: {
  system?: string;
  userText?: string;
  fileBase64?: string;
  fileMime?: string;
  imageBase64?: string;
  imageMime?: string;
  model?: string;
}): Promise<T> {
  const key = getGeminiKey();

  // Always use gemini-2.5-flash, mapping any old model names
  const model = "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const parts: Array<Record<string, unknown>> = [];
  if (opts.userText) {
    parts.push({ text: opts.userText });
  }
  // Inline file (PDF, DOCX, etc.)
  if (opts.fileBase64 && opts.fileMime) {
    parts.push({
      inlineData: {
        mimeType: opts.fileMime,
        data: opts.fileBase64,
      },
    });
  }
  // Inline image
  if (opts.imageBase64 && opts.imageMime) {
    parts.push({
      inlineData: {
        mimeType: opts.imageMime,
        data: opts.imageBase64,
      },
    });
  }

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseMimeType: "application/json",
    },
  };

  if (opts.system) {
    body.systemInstruction = {
      parts: [{ text: opts.system }],
    };
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini chat failed ${res.status}: ${errText}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const raw = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  return JSON.parse(cleaned) as T;
}