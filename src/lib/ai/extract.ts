import {
  createChatCompletion,
  extractJson,
  getAiConfig,
  getSpeakerRoleHint,
  type MessageContent
} from "./provider";

export type ExtractedMessage = {
  speaker: "me" | "opponent";
  text: string;
};

export type ExtractDialogueResult = {
  source: "mock" | "ai";
  messages: ExtractedMessage[];
  dialogueText: string;
};

export async function extractDialogueWithOptionalAi(
  imageDataUrl: string,
  speakerSide: string
): Promise<ExtractDialogueResult> {
  const config = getAiConfig();

  if (!config.apiKey) {
    return {
      source: "mock",
      messages: [],
      dialogueText: ""
    };
  }

  try {
    const messages = await extractDialogueFromImage(imageDataUrl, speakerSide);

    return {
      source: "ai",
      messages,
      dialogueText: messagesToDialogueText(messages)
    };
  } catch (error) {
    console.error("Dialogue extraction failed:", error);
    return {
      source: "mock",
      messages: [],
      dialogueText: ""
    };
  }
}

export function messagesToDialogueText(messages: ExtractedMessage[]) {
  return messages
    .map((message) => {
      const speaker = message.speaker === "me" ? "我" : "对方";
      return `${speaker}：${message.text}`;
    })
    .join("\n");
}

async function extractDialogueFromImage(imageDataUrl: string, speakerSide: string) {
  const config = getAiConfig();
  const speakerRoleHint = getSpeakerRoleHint(speakerSide);
  const content: MessageContent = [
    {
      type: "text",
      text: [
        "你只负责从聊天截图中转写对话，不要分析，不要给建议。",
        speakerRoleHint,
        "请按照截图从上到下的顺序输出消息。",
        "每条消息的 speaker 只能是 me 或 opponent。",
        "me 表示我发出的消息；opponent 表示对方发出的消息。",
        "如果某条消息在我指定的气泡一侧，就必须标为 me；在另一侧就必须标为 opponent。",
        "输出 JSON：{\"messages\":[{\"speaker\":\"me\",\"text\":\"...\"}]}"
      ].join("\n")
    },
    {
      type: "image_url",
      image_url: {
        url: imageDataUrl,
        detail: "high"
      }
    },
    {
      type: "text",
      text: ["再次确认角色：", speakerRoleHint, "不要把双方消息对调。"].join("\n")
    }
  ];

  const rawText = await createChatCompletion(
    config,
    "你是严格的聊天截图 OCR 转写器，只输出 JSON。",
    content,
    0
  );
  const parsed = JSON.parse(extractJson(rawText)) as {
    messages?: Array<{ speaker?: string; text?: string }>;
  };

  return (Array.isArray(parsed.messages) ? parsed.messages : [])
    .map((message) => ({
      speaker: (message.speaker === "me" ? "me" : "opponent") as ExtractedMessage["speaker"],
      text: String(message.text ?? "").trim()
    }))
    .filter((message) => message.text);
}
