import { AnalyzeResult, createMockAnalysis, type AnalyzeRequest } from "../analysis";
import {
  createChatCompletion,
  extractJson,
  getAiConfig,
  getSpeakerRoleHint,
  type MessageContent
} from "./provider";

const systemPrompt = `你是一个中文恋爱聊天教练。
你的任务是帮助“用户本人/我”理解对方的表达，并生成“我下一句应该发给对方的话”。

硬性角色规则：
1. “我”、“用户”永远代表使用本系统的人。
2. “她”、“女生”、“对方”永远代表聊天对象。
3. 如果聊天文本写着“对方：应该是的”，这句话就是对方说的；你必须基于这句话分析对方，并生成“我”接下来怎么回。
4. replies 必须是我可以直接发出的消息，不能像是对方在回复我。

输出要求：
1. 不要声称能精准读心，只能说“可能”“倾向于”“从内容看”。
2. 不鼓励操控、PUA、骚扰、欺骗、威胁或越界行为。
3. 如果内容涉及未成年人、性胁迫、自伤、暴力威胁，应该提醒用户停止推进并寻求现实帮助。
4. emotion、subtext、stage、risk、strategy 都必须站在“我”的视角。
5. 输出必须是 JSON，字段为 emotion、subtext、stage、risk、strategy、interestScore、temperatureLabel、confidence、coachSummary、replies、avoid、safetyNote。
6. interestScore 和 confidence 是 0-100 的数字。
7. replies 是数组，包含 3 条对象，每条有 label 和 text。
8. avoid 是字符串数组。`;

export async function analyzeDialogueWithOptionalAi(input: AnalyzeRequest): Promise<AnalyzeResult> {
  const config = getAiConfig();

  if (!config.apiKey) {
    return createMockAnalysis(input);
  }

  try {
    const content: MessageContent = [
      {
        type: "text",
        text: [
          "请先识别聊天双方：我=用户本人；对方=聊天对象。",
          getSpeakerRoleHint(input.speakerSide),
          "核心任务：分析对方最后一句或最后一个有效回应，然后生成我下一条可以发给对方的话。",
          `关系目标：${input.relationshipGoal}`,
          `回复风格：${input.replyTone}`,
          `关系对象：${input.relationName || "暂未填写"}`,
          `聊天文本：${input.chatText || "用户未提供可分析文本。"}`
        ].join("\n")
      }
    ];
    const rawText = await createChatCompletion(config, systemPrompt, content, 0.35);

    return parseAiResult(rawText);
  } catch (error) {
    console.error("AI analysis failed, falling back to mock result:", error);
    return createMockAnalysis(input);
  }
}

function parseAiResult(rawText: string): AnalyzeResult {
  const parsed = JSON.parse(extractJson(rawText)) as Partial<AnalyzeResult>;

  return {
    source: "ai",
    emotion: String(parsed.emotion ?? ""),
    subtext: String(parsed.subtext ?? ""),
    stage: String(parsed.stage ?? ""),
    risk: String(parsed.risk ?? ""),
    strategy: String(parsed.strategy ?? ""),
    interestScore: clampScore(parsed.interestScore, 63),
    temperatureLabel: String(parsed.temperatureLabel ?? "中偏低"),
    confidence: clampScore(parsed.confidence, 72),
    coachSummary: String(parsed.coachSummary ?? "先稳住节奏，接住对方状态，再轻轻延展话题。"),
    replies: Array.isArray(parsed.replies) ? parsed.replies.slice(0, 3) : [],
    avoid: Array.isArray(parsed.avoid) ? parsed.avoid : [],
    safetyNote: String(parsed.safetyNote ?? "分析结果仅供沟通参考。")
  };
}

function clampScore(value: unknown, fallback: number) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    return fallback;
  }

  return Math.min(100, Math.max(0, Math.round(numberValue)));
}
