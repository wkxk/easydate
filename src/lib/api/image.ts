import { NextResponse } from "next/server";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export async function readImageDataUrl(image: FormDataEntryValue | null) {
  if (!(image instanceof File) || image.size === 0) {
    return undefined;
  }

  if (!image.type.startsWith("image/")) {
    return NextResponse.json({ error: "请上传图片格式的聊天截图。" }, { status: 400 });
  }

  if (image.size > MAX_IMAGE_SIZE) {
    return NextResponse.json({ error: "图片不能超过 5MB。" }, { status: 400 });
  }

  const buffer = Buffer.from(await image.arrayBuffer());

  return `data:${image.type};base64,${buffer.toString("base64")}`;
}
