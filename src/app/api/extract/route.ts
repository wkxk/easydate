import { NextResponse } from "next/server";

import { readImageDataUrl } from "@/lib/api/image";
import { extractDialogueWithOptionalAi } from "@/lib/ai/extract";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const speakerSide = String(formData.get("speakerSide") ?? "right");
  const imageDataUrl = await readImageDataUrl(formData.get("image"));

  if (!imageDataUrl) {
    return NextResponse.json({ error: "请上传聊天截图。" }, { status: 400 });
  }

  if (imageDataUrl instanceof NextResponse) {
    return imageDataUrl;
  }

  const result = await extractDialogueWithOptionalAi(imageDataUrl, speakerSide);

  return NextResponse.json(result);
}
