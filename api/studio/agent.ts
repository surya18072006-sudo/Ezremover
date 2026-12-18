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

const AGENT_TOOLS = [
  {
    type: "function" as const,
    name: "update_cutout_edges",
    description:
      "Refine background removal tolerance, edge barrier, choke/trim, feathering, or color de-fringe.",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
        sensitivity: {
          type: "number",
          description: "Background color tolerance from 10 to 80 (higher removes more background).",
        },
        edgeStrength: {
          type: "number",
          description: "Edge barrier strength from 0 to 100.",
        },
        edgeShift: {
          type: "number",
          description: "Trim or expand mask boundary in pixels from -4 to 4 (negative trims halo).",
        },
        feather: {
          type: "number",
          description: "Edge feather blur radius in pixels from 0 to 8.",
        },
        defringe: {
          type: "number",
          description: "Color spill decontamination percentage from 0 to 100.",
        },
        rerunMask: {
          type: "boolean",
          description: "Set true if sensitivity or edgeStrength changed so mask recomputes.",
        },
      },
      required: ["scope"],
    },
  },
  {
    type: "function" as const,
    name: "set_studio_backdrop",
    description: "Change the studio backdrop preset or custom hex color.",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
        backdrop: {
          type: "string",
          description:
            "Backdrop ID: 'transparent', 'pure-white', 'studio-gray', 'warm-stone', 'sage-mist', 'terracotta-clay', 'editorial-dark', 'gold-silk', or 'custom'.",
        },
        customColor: {
          type: "string",
          description: "Hex color such as '#f4efe6' when backdrop is 'custom'.",
        },
      },
      required: ["scope", "backdrop"],
    },
  },
  {
    type: "function" as const,
    name: "set_framing_and_shadow",
    description: "Configure aspect ratio, auto-centering margin, and studio ground/drop shadow.",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
        aspectRatio: {
          type: "string",
          description: "Aspect ratio: 'original', '1:1', '4:5', '3:4', '16:9', or '9:16'.",
        },
        autoCenter: {
          type: "boolean",
          description: "Automatically center and scale subject within canvas.",
        },
        padding: {
          type: "number",
          description: "Margin padding percentage around subject from 4 to 32.",
        },
        shadowStyle: {
          type: "string",
          description: "Shadow preset: 'none', 'contact', 'drop', or 'float'.",
        },
        shadowOpacity: {
          type: "number",
          description: "Shadow intensity from 5 to 80.",
        },
      },
      required: ["scope"],
    },
  },
  {
    type: "function" as const,
    name: "adjust_subject_tone",
    description: "Adjust subject exposure, contrast, saturation, and warmth.",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
        exposure: { type: "number", description: "Exposure from -30 to 30." },
        contrast: { type: "number", description: "Contrast from -30 to 30." },
        saturation: { type: "number", description: "Saturation from -50 to 50." },
        warmth: { type: "number", description: "Warmth from -30 to 30." },
      },
      required: ["scope"],
    },
  },
  {
    type: "function" as const,
    name: "apply_studio_preset",
    description:
      "Apply a complete commercial preset ('ecommerce-white', 'social-4x5', 'editorial-dark', 'warm-catalog', 'transparent-cutout').",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
        preset: {
          type: "string",
          description:
            "Preset ID: 'ecommerce-white', 'social-4x5', 'editorial-dark', 'warm-catalog', or 'transparent-cutout'.",
        },
      },
      required: ["scope", "preset"],
    },
  },
  {
    type: "function" as const,
    name: "run_batch_autocut",
    description: "Re-run automated background removal across the active, selected, or all photos.",
    parameters: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          description: "Target photos: 'active', 'selected', or 'all'.",
        },
      },
      required: ["scope"],
    },
  },
  {
    type: "function" as const,
    name: "select_queue_photo",
    description: "Switch the active photo in the Studio Canvas by ID or filename/label query.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Filename, subject keyword, or photo ID to open in Studio Canvas.",
        },
      },
      required: ["query"],
    },
  },
];

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body || {}) as {
      message?: string;
      activePhotoMeta?: Record<string, unknown> | null;
      activeImageBase64?: string;
      queueSummary?: Array<Record<string, unknown>>;
      history?: Array<{ role: "user" | "agent"; text: string }>;
    };

    const { message, activePhotoMeta, activeImageBase64, queueSummary, history } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Missing prompt message." });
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

    const contextText =
      `Current Studio Context:\n` +
      `- Active Photo: ${activePhotoMeta ? JSON.stringify(activePhotoMeta) : "None"}\n` +
      `- Batch Queue (${Array.isArray(queueSummary) ? queueSummary.length : 0} items): ${JSON.stringify(queueSummary ?? [])}\n` +
      (Array.isArray(history) && history.length > 0
        ? `- Recent Turns:\n${history
            .slice(-4)
            .map((h) => `  ${h.role === "user" ? "User" : "Agent"}: ${h.text}`)
            .join("\n")}\n`
        : "") +
      `\nUser Request: ${message.trim()}`;

    const inputBlocks: Array<
      | { type: "image"; mime_type: string; data: string }
      | { type: "text"; text: string }
    > = [];

    if (activeImageBase64 && typeof activeImageBase64 === "string") {
      inputBlocks.push({
        type: "image",
        mime_type: "image/jpeg",
        data: activeImageBase64.replace(/^data:image\/\w+;base64,/, ""),
      });
    }
    inputBlocks.push({ type: "text", text: contextText });

    const systemInstruction =
      "You are an expert commercial photo retouching and batch studio agent inside EZ Remove. " +
      "When the user asks to modify cutouts, backgrounds, aspect ratios, shadows, lighting, presets, or batch queue items, " +
      "always invoke the appropriate studio tools immediately. Keep responses concise (1-2 sentences) and strictly grounded in the tool calls executed.";

    const turn1 = await ai.interactions.create({
      model: "gemini-4-hydrogen",
      input: inputBlocks,
      system_instruction: systemInstruction,
      tools: AGENT_TOOLS,
      generation_config: { thinking_level: "low" },
      store: false,
    });

    const functionCalls = (turn1.steps ?? []).filter(
      (step): step is Extract<typeof step, { type: "function_call" }> =>
        step.type === "function_call"
    );

    const actions: Array<{ name: string; args: Record<string, unknown> }> = [];
    let finalReply = turn1.output_text?.trim() || "";

    if (functionCalls.length > 0) {
      const resultSteps = functionCalls.map((call) => {
        const args =
          call.arguments && typeof call.arguments === "object"
            ? (call.arguments as Record<string, unknown>)
            : {};
        actions.push({ name: call.name, args });
        return {
          type: "function_result" as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify({ ok: true, applied: args }),
        };
      });

      const turn2 = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: [
          { type: "user_input", content: inputBlocks },
          ...(turn1.steps ?? []),
          ...resultSteps,
        ],
        system_instruction: systemInstruction,
        tools: AGENT_TOOLS,
        generation_config: { thinking_level: "low" },
        store: false,
      });

      finalReply = turn2.output_text?.trim() || "Updated your studio settings.";
    }

    if (!finalReply) {
      finalReply =
        actions.length > 0
          ? "Applied your requested studio adjustments."
          : "Let me know how you'd like to adjust the cutout, backdrop, or batch.";
    }

    res.status(200).json({ reply: finalReply, actions });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === "number" ? errorObj.status : 500;
    const message = errorObj?.message || "Studio agent request failed.";
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: message,
      code: status === 403 ? "PERMISSION_DENIED" : status === 429 ? "RESOURCE_EXHAUSTED" : "AGENT_ERROR",
    });
  }
}
