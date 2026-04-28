export type User = {
  id: string;
  nickname: string;
  membership: "free" | "pro";
  credits: number;
  createdAt: string;
};

export type Relation = {
  id: string;
  userId: string;
  name: string;
  stage: "new" | "warming" | "dating" | "cooling" | "repairing";
  lastScore: number;
  notes?: string;
  updatedAt: string;
};

export type Conversation = {
  id: string;
  userId: string;
  relationId?: string;
  source: "image" | "text";
  goal: string;
  tone: string;
  createdAt: string;
};

export type ConversationMessage = {
  id: string;
  conversationId: string;
  speaker: "me" | "opponent";
  text: string;
  order: number;
};

export type AnalysisReport = {
  id: string;
  conversationId: string;
  interestScore: number;
  temperatureLabel: string;
  confidence: number;
  emotion: string;
  subtext: string;
  stage: string;
  risk: string;
  strategy: string;
  coachSummary: string;
  createdAt: string;
};

export type ReplySuggestion = {
  id: string;
  reportId: string;
  label: string;
  text: string;
  copiedAt?: string;
};

export type PaymentOrder = {
  id: string;
  userId: string;
  plan: "single" | "pack10" | "monthly";
  amountCents: number;
  status: "pending" | "paid" | "closed";
  createdAt: string;
};

export const appModules = [
  "auth",
  "user",
  "analysis",
  "conversation",
  "relationProfile",
  "payment",
  "safety",
  "provider"
] as const;

export const appTabs = [
  { id: "coach", label: "首页" },
  { id: "report", label: "报告" },
  { id: "cases", label: "案例" },
  { id: "profile", label: "我的" }
] as const;
