import type { AnalyzeResult, AnalyzeRequest } from "./analysis";
import { analyzeDialogueWithOptionalAi } from "./ai/analyze";
import { extractDialogueWithOptionalAi } from "./ai/extract";

export { extractDialogueWithOptionalAi };

export async function analyzeWithOptionalAi(
  input: AnalyzeRequest,
  imageDataUrl?: string
): Promise<AnalyzeResult> {
  const extracted = imageDataUrl
    ? await extractDialogueWithOptionalAi(imageDataUrl, input.speakerSide)
    : undefined;
  const chatText = [input.chatText.trim(), extracted?.dialogueText].filter(Boolean).join("\n\n");

  return analyzeDialogueWithOptionalAi({
    ...input,
    chatText
  });
}
