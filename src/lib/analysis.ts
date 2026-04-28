export type AnalyzeRequest = {
  chatText: string;
  relationshipGoal: string;
  replyTone: string;
  speakerSide: string;
  relationName?: string;
  hasImage: boolean;
};

export type AnalyzeResult = {
  source: "mock" | "ai";
  emotion: string;
  subtext: string;
  stage: string;
  risk: string;
  strategy: string;
  interestScore: number;
  temperatureLabel: string;
  confidence: number;
  coachSummary: string;
  replies: {
    label: string;
    text: string;
  }[];
  avoid: string[];
  safetyNote: string;
};

const casualReplies = [
  "哈哈我懂你的意思，那我先不贫了。你现在是想让我认真回答，还是想看我怎么哄你？",
  "听起来你今天状态有点不一样，我先不急着下结论。要不要跟我说说发生了什么？",
  "那我换个说法：我是在意你的，只是刚才表达得不够好。"
];

const warmReplies = [
  "我感觉你可能有点累或者不太想聊，我就不一直追问了。等你舒服点，我们再慢慢说。",
  "我不是想给你压力，只是想更了解你一点。你愿意说的时候我都在。",
  "如果我刚才让你不舒服了，先跟你说声抱歉。我想把话说清楚，不想让你误会。"
];

const directReplies = [
  "我想认真问一下，你现在更想继续了解，还是觉得节奏需要慢一点？我尊重你的感受。",
  "我对你是有好感的，但我也不想靠猜。你可以直接告诉我你现在的想法。",
  "这件事我愿意沟通清楚。你在意的点是什么？我想听真实的。"
];

export function createMockAnalysis(input: AnalyzeRequest): AnalyzeResult {
  const text = input.chatText.trim();
  const lowerText = text.toLowerCase();

  const looksCold =
    text.length < 30 ||
    ["嗯", "哦", "好吧", "再说", "忙", "呵呵"].some((word) => text.includes(word));
  const hasConflict = ["烦", "算了", "别", "不想", "吵", "生气"].some((word) =>
    text.includes(word)
  );
  const hasWarmSignal = ["哈哈", "想你", "下次", "可以呀", "有空", "期待"].some((word) =>
    text.includes(word)
  );
  const asksQuestion = text.includes("?") || text.includes("？") || lowerText.includes("why");

  const emotion = hasConflict
    ? "对方可能有防御、委屈或不满情绪，需要先降温。"
    : hasWarmSignal
      ? "对方有一定回应意愿，气氛偏轻松，可以顺势推进。"
      : looksCold
        ? "对方回应偏短，可能在观望、忙碌或兴趣不足。"
        : "对方还在正常互动中，重点是保持自然和稳定。";

  const stage = hasConflict
    ? "争执或冷淡修复期"
    : hasWarmSignal
      ? "暧昧升温期"
      : asksQuestion
        ? "互相试探期"
        : "早期了解期";

  const risk = hasConflict
    ? "不要继续解释、反驳或追问对错，先承认感受。"
    : looksCold
      ? "不要连发长段消息，也不要用质问式语气确认关系。"
      : "不要过早表白或过度暴露需求感，保持轻松互动。";

  const toneReplies =
    input.replyTone === "direct"
      ? directReplies
      : input.replyTone === "warm"
        ? warmReplies
        : casualReplies;

  return {
    source: "mock",
    emotion,
    subtext: input.hasImage
      ? "已收到截图。当前未配置真实视觉模型，因此这是基于附带文本和通用聊天信号的示例分析。"
      : "对方真正关注的可能不是字面内容，而是你的态度、边界感和是否能接住情绪。",
    stage,
    risk,
    strategy:
      input.relationshipGoal === "repair"
        ? "先降温和共情，再用一句开放问题邀请对方表达。"
        : input.relationshipGoal === "date"
          ? "先轻松回应，再给一个低压力、具体的邀约选项。"
          : "先稳定聊天氛围，避免急着定义关系。",
    interestScore: hasWarmSignal ? 78 : looksCold ? 48 : 64,
    temperatureLabel: hasConflict ? "降温中" : hasWarmSignal ? "升温中" : "中偏低",
    confidence: input.hasImage ? 68 : 76,
    coachSummary: "这个阶段先别急着推进，接住对方状态，再用轻松问题延展话题。",
    replies: toneReplies.map((reply, index) => ({
      label: ["稳妥型", "温柔型", "推进型"][index],
      text: reply
    })),
    avoid: ["不要阴阳怪气。", "不要连续追问“你是不是不喜欢我”。", "不要复制太油腻或套路感很强的话。"],
    safetyNote: "分析结果仅供沟通参考，不代表对任何人的心理状态作确定判断。"
  };
}
