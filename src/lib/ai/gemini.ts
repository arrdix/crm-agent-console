import { z } from "zod";

const GEMINI_GENERATE_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const GEMINI_EMBED_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent";

const geminiTextResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional() })),
        }),
      }),
    )
    .optional(),
});

const geminiEmbeddingResponseSchema = z.object({
  embedding: z.object({
    values: z.array(z.number()),
  }),
});

type GenerateJsonOptions<T extends z.ZodTypeAny> = {
  apiKey: string;
  prompt: string;
  schema: T;
};

export function requireGeminiApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  return apiKey;
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function generateGeminiText(apiKey: string, prompt: string): Promise<string> {
  let lastStatus = 0;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${GEMINI_GENERATE_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    lastStatus = response.status;

    if (response.ok) {
      const payload = geminiTextResponseSchema.parse(await response.json());
      const text = payload.candidates?.[0]?.content.parts.map((part) => part.text ?? "").join("").trim();

      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      return text;
    }

    if (![429, 500, 502, 503, 504].includes(response.status)) {
      break;
    }

    await wait(500 * (attempt + 1));
  }

  throw new Error(`Gemini text generation failed with status ${lastStatus}`);
}

export async function generateGeminiJson<T extends z.ZodTypeAny>({
  apiKey,
  prompt,
  schema,
}: GenerateJsonOptions<T>): Promise<z.infer<T>> {
  const text = await generateGeminiText(
    apiKey,
    `${prompt}\n\nReturn only valid JSON. Do not include Markdown fences or explanatory text.`,
  );
  const cleaned = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "");

  return schema.parse(JSON.parse(cleaned));
}

export async function embedGeminiText(apiKey: string, text: string): Promise<number[]> {
  let lastStatus = 0;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${GEMINI_EMBED_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
        outputDimensionality: 768,
      }),
    });

    lastStatus = response.status;

    if (response.ok) {
      const payload = geminiEmbeddingResponseSchema.parse(await response.json());

      return payload.embedding.values;
    }

    if (![429, 500, 502, 503, 504].includes(response.status)) {
      break;
    }

    await wait(500 * (attempt + 1));
  }

  throw new Error(`Gemini embedding failed with status ${lastStatus}`);
}
