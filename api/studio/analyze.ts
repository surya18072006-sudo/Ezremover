import { GoogleGenAI } from "@google/genai";

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => {
    json: (data: unknown) => void;
  };
}

const STUDIO_ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    subjectLabel: {
      type: "string",
      description: "Short 2-4 word clean product or subject title suitable for a file SKU name.",
    },
    category: {
      type: "string",
      description: "Subject category: product, footwear, apparel, electronics, cosmetics, decor, portrait, or other.",
    },
    subjectBox: {
      type: "object",
      properties: {
        ymin: { type: "number", description: "Top edge 0-1000" },
        xmin: { type: "number", description: "Left edge 0-1000" },
        ymax: { type: "number", description: "Bottom edge 0-1000" },
        xmax: { type: "number", description: "Right edge 0-1000" },
      },
      required: ["ymin", "xmin", "ymax", "xmax"],
    },
    foregroundSeeds: {
      type: "array",
      description: "4 to 6 points (0-1000 normalized) guaranteed to lie inside the main foreground subject across its distinct materials/colors.",
      items: {
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
        },
        required: ["x", "y"],
      },
    },
    backgroundSeeds: {
      type: "array",
      description: "4 to 6 points (0-1000 normalized) guaranteed to lie in the background, including any interior enclosed gaps.",
      items: {
        type: "object",
        properties: {
          x: { type: "number" },
          y: { type: "number" },
        },
        required: ["x", "y"],
      },
    },
    recommendedPreset: {
      type: "string",
      description: "Best studio backdrop ID: transparent, pure-white, studio-gray, warm-stone, sage-mist, or editorial-dark.",
    },
    suggestedSensitivity: {
      type: "number",
      description: "Recommended perceptual color tolerance from 15 to 65 for clean background separation.",
    },
    lightingNotes: {
      type: "string",
      description: "One concise sentence describing subject edge separation and studio lighting recommendation.",
    },
  },
  required: [
    "subjectLabel",
    "category",
    "subjectBox",
    "foregroundSeeds",
    "backgroundSeeds",
    "recommendedPreset",
    "suggestedSensitivity",
    "lightingNotes",
  ],
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body || {}) as {
      imageBase64?: string;
      mimeType?: string;
      filename?: string;
    };

    const { imageBase64, mimeType, filename } = body;

    if (!imageBase64 || typeof imageBase64 !== "string") {
      res.status(400).json({ error: "Missing imageBase64 payload." });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key is not configured in environment variables.",
        code: "MISSING_API_KEY",
      });
      return;
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const safeMime =
      mimeType && /^image\/(png|jpeg|jpg|webp)$/i.test(mimeType)
        ? mimeType === "image/jpg"
          ? "image/jpeg"
          : mimeType
        : "image/jpeg";

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const interaction = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: [
        {
          type: "image",
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: "text",
          text:
            `Analyze this studio photo${filename ? ` (${filename})` : ""} for automated background removal and studio relighting. ` +
            `Return precise normalized 0-1000 bounding coordinates for the primary foreground subject, 5 foreground seed points covering different parts/colors of the subject, ` +
            `5 background seed points (including any enclosed interior background pockets like inside handles or arches), a recommended studio backdrop preset, ` +
            `an optimal segmentation tolerance (15-65), and a brief studio lighting note.`,
        },
      ],
      system_instruction:
        "You are a precision commercial photo retouching engine. Output only accurate spatial coordinates and studio parameters matching the JSON schema.",
      generation_config: {
        thinking_level: "low",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: STUDIO_ANALYSIS_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: "Empty response from studio analyzer." });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.status(200).json({ analysis: parsed });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
    const message = errorObj?.message || "Failed to analyze image for studio cutout.";
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: message,
      code: status === 403 ? "PERMISSION_DENIED" : status === 429 ? "RESOURCE_EXHAUSTED" : "ANALYZE_ERROR",
    });
  }
}
