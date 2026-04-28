export type AiConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type MessageContent = Array<
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } }
>;

export function getAiConfig(): AiConfig {
  if (process.env.AI_API_KEY) {
    return {
      apiKey: process.env.AI_API_KEY,
      baseUrl: process.env.AI_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1",
      model: process.env.AI_MODEL || "qwen-vl-plus"
    };
  }

  return {
    apiKey: process.env.OPENAI_API_KEY || "",
    baseUrl: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    model: process.env.OPENAI_MODEL || "gpt-4o-mini"
  };
}

export async function createChatCompletion(
  config: AiConfig,
  system: string,
  content: MessageContent,
  temperature: number
) {
  const response = await fetch(`${normalizeBaseUrl(config.baseUrl)}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: "system",
          content: system
        },
        {
          role: "user",
          content
        }
      ],
      response_format: { type: "json_object" },
      temperature
    })
  });

  if (!response.ok) {
    throw new Error(`AI request failed: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const rawText = data.choices?.[0]?.message?.content;

  if (!rawText) {
    throw new Error("AI response did not contain output text.");
  }

  return rawText;
}

export function extractJson(text: string) {
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const match = trimmed.match(/\{[\s\S]*\}/);

  if (!match) {
    throw new Error("AI response is not valid JSON.");
  }

  return match[0];
}

export function getSpeakerRoleHint(speakerSide: string) {
  if (speakerSide === "left") {
    return "用户指定：截图里左侧/灰色气泡=我发出的消息；右侧/绿色气泡=对方发出的消息。必须以这个方向为准。";
  }

  return "用户指定：截图里右侧/绿色气泡=我发出的消息；左侧/灰色气泡=对方发出的消息。必须以这个方向为准。";
}

function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.replace(/\/+$/, "");
}
