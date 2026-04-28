import { NextResponse } from "next/server";

import { analyzeDialogueWithOptionalAi } from "@/lib/ai/analyze";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  const chatText = String(body.chatText ?? "");
  const relationshipGoal = String(body.relationshipGoal ?? "keep");
  const replyTone = String(body.replyTone ?? "casual");
  const speakerSide = String(body.speakerSide ?? "right");
  const relationName = String(body.relationName ?? "");
  const hasImage = Boolean(body.hasImage);

  if (!chatText.trim()) {
    return NextResponse.json({ error: "请先确认或粘贴聊天内容。" }, { status: 400 });
  }

  const result = await analyzeDialogueWithOptionalAi({
    chatText,
    relationshipGoal,
    replyTone,
    speakerSide,
    relationName,
    hasImage
  });

  return NextResponse.json(result);
}
