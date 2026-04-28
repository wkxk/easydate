"use client";

import {
  BookOpenText,
  ClipboardList,
  ClipboardPenLine,
  Heart,
  ImagePlus,
  MessageCircle,
  UserRound
} from "lucide-react";
import Image from "next/image";
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AnalyzeResult } from "@/lib/analysis";
import type { ExtractedMessage } from "@/lib/ai/extract";
import { appTabs } from "@/lib/domain";

const situations = ["她回得很冷", "聊得还行但推进不了", "我不知道该怎么回"];
const caseItems = [
  ["她从只回“嗯”到主动找他聊天", "停止追问，调整节奏"],
  ["差点被冷处理到成功约出来", "降低需求感，重新建立轻松氛围"],
  ["聊着聊着变冷后成功拉回", "避免过度解释，改用情绪回应"]
];

type TabId = (typeof appTabs)[number]["id"];
type ExtractResult = { source: "mock" | "ai"; messages: ExtractedMessage[]; dialogueText: string };

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("coach");
  const [selectedSituation, setSelectedSituation] = useState("");
  const [situationReplyReady, setSituationReplyReady] = useState(false);
  const [inputMode, setInputMode] = useState<"image" | "text">("image");
  const [isPasteSheetClosing, setIsPasteSheetClosing] = useState(false);
  const [introStep, setIntroStep] = useState<0 | 1 | 2>(0);
  const [chatText, setChatText] = useState("");
  const [editableDialogue, setEditableDialogue] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [extractResult, setExtractResult] = useState<ExtractResult | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [error, setError] = useState("");
  const [loadingStep, setLoadingStep] = useState<"extract" | "analyze" | "">("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pasteSheetCloseTimerRef = useRef<number | null>(null);
  const screenScrollRef = useRef<HTMLElement | null>(null);

  const imagePreview = useMemo(() => (image ? URL.createObjectURL(image) : ""), [image]);
  const isBusy = loadingStep === "extract" || loadingStep === "analyze";

  const scrollToChatBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const scrollEl = screenScrollRef.current;
    if (!scrollEl) return;

    scrollEl.scrollTo({
      top: scrollEl.scrollHeight,
      behavior
    });
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    return () => {
      if (pasteSheetCloseTimerRef.current) {
        window.clearTimeout(pasteSheetCloseTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const firstMessageTimer = window.setTimeout(() => setIntroStep(1), 250);
    const secondMessageTimer = window.setTimeout(() => setIntroStep(2), 650);

    return () => {
      window.clearTimeout(firstMessageTimer);
      window.clearTimeout(secondMessageTimer);
    };
  }, []);

  useEffect(() => {
    if (!selectedSituation) return;

    const replyTimer = window.setTimeout(() => {
      setSituationReplyReady(true);
      window.requestAnimationFrame(() => scrollToChatBottom());
    }, 300);

    return () => window.clearTimeout(replyTimer);
  }, [scrollToChatBottom, selectedSituation]);

  useEffect(() => {
    if (activeTab !== "coach") return;

    const animationFrame = window.requestAnimationFrame(() => scrollToChatBottom());
    const settleTimer = window.setTimeout(() => scrollToChatBottom(), 180);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(settleTimer);
    };
  }, [activeTab, error, imagePreview, introStep, isBusy, loadingStep, scrollToChatBottom, selectedSituation, situationReplyReady]);

  function selectSituation(value: string) {
    setSelectedSituation(value);
    setSituationReplyReady(false);
    window.requestAnimationFrame(() => scrollToChatBottom());
    window.setTimeout(() => scrollToChatBottom(), 80);
  }

  function openPasteSheet() {
    if (pasteSheetCloseTimerRef.current) {
      window.clearTimeout(pasteSheetCloseTimerRef.current);
      pasteSheetCloseTimerRef.current = null;
    }
    setIsPasteSheetClosing(false);
    setInputMode("text");
  }

  function closePasteSheet() {
    if (inputMode !== "text" || isPasteSheetClosing) return;

    setIsPasteSheetClosing(true);
    pasteSheetCloseTimerRef.current = window.setTimeout(() => {
      setInputMode("image");
      setIsPasteSheetClosing(false);
      pasteSheetCloseTimerRef.current = null;
    }, 260);
  }

  async function handleAnalyzeFlow(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    setResult(null);

    if (!image && !chatText.trim()) {
      setError("请先发聊天截图，或粘贴一段聊天记录。");
      return;
    }

    try {
      let dialogueText = chatText.trim();

      if (image) {
        setLoadingStep("extract");
        const formData = new FormData();
        formData.append("speakerSide", "right");
        formData.append("image", image);
        const response = await fetch("/api/extract", { method: "POST", body: formData });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "识别失败，请稍后再试。");
        dialogueText = [dialogueText, data.dialogueText].filter(Boolean).join("\n");
        setExtractResult({ ...data, dialogueText });
      } else {
        setExtractResult({ source: "mock", messages: [], dialogueText });
      }

      setEditableDialogue(dialogueText);
      setLoadingStep("analyze");
      const analyzeResponse = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatText: dialogueText,
          relationshipGoal: selectedSituation.includes("推进") ? "date" : "keep",
          replyTone: "warm",
          speakerSide: "right",
          relationName: "她",
          hasImage: Boolean(image)
        })
      });
      const data = await analyzeResponse.json();
      if (!analyzeResponse.ok) throw new Error(data.error || "分析失败，请稍后再试。");
      setResult(data);
      setActiveTab("report");
    } catch (err) {
      setError(err instanceof Error ? err.message : "分析失败，请稍后再试。");
    } finally {
      setLoadingStep("");
    }
  }

  function triggerUpload() {
    setActiveTab("coach");
    setIsPasteSheetClosing(false);
    setInputMode("image");
    window.setTimeout(() => fileInputRef.current?.click(), 0);
  }

  return (
    <main className="app-page">
      <section className="phone-shell">
        <AppHeader activeTab={activeTab} />
        <section className="screen-scroll" ref={screenScrollRef}>
          {activeTab === "coach" ? (
            <HomeScreen
              error={error}
              fileInputRef={fileInputRef}
              imagePreview={imagePreview}
              introStep={introStep}
              isBusy={isBusy}
              loadingStep={loadingStep}
              selectedSituation={selectedSituation}
              situationReplyReady={situationReplyReady}
              setImage={setImage}
              onOpenPasteSheet={openPasteSheet}
              onSelectSituation={selectSituation}
              onAnalyze={handleAnalyzeFlow}
            />
          ) : null}
          {activeTab === "report" ? (
            <ReportScreen
              dialogueText={editableDialogue}
              extractResult={extractResult}
              isBusy={isBusy}
              result={result}
              onBackToCoach={() => setActiveTab("coach")}
              onUpload={triggerUpload}
            />
          ) : null}
          {activeTab === "cases" ? <CasesScreen onAnalyze={() => setActiveTab("coach")} /> : null}
          {activeTab === "profile" ? <ProfileScreen result={result} /> : null}
        </section>
        <BottomCta activeTab={activeTab} onUpload={triggerUpload} />
        <TabBar activeTab={activeTab} onChange={setActiveTab} />
        {activeTab === "coach" && inputMode === "text" ? (
          <PasteChatSheet
            chatText={chatText}
            isClosing={isPasteSheetClosing}
            isBusy={isBusy}
            setChatText={setChatText}
            onAnalyze={handleAnalyzeFlow}
            onClose={closePasteSheet}
          />
        ) : null}
      </section>
    </main>
  );
}

function AppHeader({ activeTab }: { activeTab: TabId }) {
  if (activeTab === "coach") {
    return (
      <header className="app-header home">
        <div>
          <h1>聊天分析助手</h1>
          <p>帮你判断她真实想法</p>
        </div>
        <span className="online-pill">
          <i />
          在线
        </span>
      </header>
    );
  }
  const titleMap: Record<TabId, string> = {
    coach: "聊天分析助手",
    report: "分析结果",
    cases: "真实案例",
    profile: "我的"
  };
  return (
    <header className="app-header plain">
      <button type="button">‹</button>
      <strong>{titleMap[activeTab]}</strong>
      <span>{activeTab === "report" ? "分享" : ""}</span>
    </header>
  );
}

function HomeScreen({
  error,
  fileInputRef,
  imagePreview,
  introStep,
  isBusy,
  loadingStep,
  selectedSituation,
  situationReplyReady,
  setImage,
  onOpenPasteSheet,
  onSelectSituation,
  onAnalyze
}: {
  error: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  imagePreview: string;
  introStep: 0 | 1 | 2;
  isBusy: boolean;
  loadingStep: "extract" | "analyze" | "";
  selectedSituation: string;
  situationReplyReady: boolean;
  setImage: (value: File | null) => void;
  onOpenPasteSheet: () => void;
  onSelectSituation: (value: string) => void;
  onAnalyze: (event?: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  return (
    <form className="chat-flow" onSubmit={onAnalyze}>
      {introStep === 0 ? <TypingBubble /> : null}
      {introStep >= 1 ? (
        <AiBubble>
          <p>我可以帮你看聊天，判断她对你有没有意思💬</p>
        </AiBubble>
      ) : null}
      {introStep === 1 ? <TypingBubble /> : null}
      {introStep >= 2 ? (
        <>
          <AiBubble>
            <p>👉 你现在是什么情况？</p>
          </AiBubble>
          <div className="choice-grid">
            {situations.map((item) => (
              <button
                className={selectedSituation === item ? "active" : ""}
                disabled={situationReplyReady}
                key={item}
                type="button"
                onClick={() => onSelectSituation(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {selectedSituation ? (
        <>
          <UserBubble>{selectedSituation}</UserBubble>
          {situationReplyReady ? (
            <>
              <AiBubble>
                <p>可以，把你们的聊天发我一段，我帮你看👀</p>
              </AiBubble>
              <section className="upload-actions">
                <label className="upload-btn-main pulse-ring">
                  <ImagePlus className="button-icon" />
                  发聊天截图（推荐）
                  <input
                    ref={fileInputRef}
                    accept="image/*"
                    type="file"
                    onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                  />
                </label>
                <button className="upload-btn-secondary" type="button" onClick={onOpenPasteSheet}>
                  <ClipboardPenLine className="button-icon" />
                  粘贴聊天记录
                </button>
                {imagePreview ? <Image className="chat-preview" src={imagePreview} alt="聊天截图预览" width={720} height={420} unoptimized /> : null}
              </section>
            </>
          ) : (
            <TypingBubble />
          )}
        </>
      ) : null}
      {isBusy ? <LoadingConversation loadingStep={loadingStep} /> : null}
      {error ? <p className="error-card">{error}</p> : null}
    </form>
  );
}

function PasteChatSheet({
  chatText,
  isClosing,
  isBusy,
  onAnalyze,
  onClose,
  setChatText
}: {
  chatText: string;
  isClosing: boolean;
  isBusy: boolean;
  onAnalyze: () => Promise<void>;
  onClose: () => void;
  setChatText: (value: string) => void;
}) {
  const dragStateRef = useRef({ active: false, offset: 0, startY: 0 });
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [hasEntered, setHasEntered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  function handleDragStart(event: ReactPointerEvent<HTMLSpanElement>) {
    if (isClosing) return;

    dragStateRef.current = { active: true, offset: 0, startY: event.clientY };
    setHasEntered(true);
    setIsDragging(true);
    setDragOffset(0);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event: ReactPointerEvent<HTMLSpanElement>) {
    if (!dragStateRef.current.active || isClosing) return;

    const nextOffset = Math.max(0, event.clientY - dragStateRef.current.startY);
    dragStateRef.current.offset = nextOffset;
    setDragOffset(nextOffset);
  }

  function handleDragEnd(event: ReactPointerEvent<HTMLSpanElement>) {
    if (!dragStateRef.current.active) return;

    const sheetHalfHeight = (sheetRef.current?.offsetHeight ?? 0) / 2;
    const shouldClose = dragStateRef.current.offset > sheetHalfHeight;
    dragStateRef.current.active = false;
    setIsDragging(false);
    event.currentTarget.releasePointerCapture(event.pointerId);

    if (shouldClose) {
      onClose();
      return;
    }

    dragStateRef.current.offset = 0;
    setDragOffset(0);
  }

  const sheetStyle = {
    "--sheet-drag-offset": `${dragOffset}px`,
    transform: dragOffset ? `translateY(${dragOffset}px)` : undefined
  } as CSSProperties;

  return (
    <section className={`paste-sheet-backdrop${isClosing ? " closing" : ""}`} onClick={onClose}>
      <div
        ref={sheetRef}
        className={`paste-sheet${hasEntered ? " entered" : ""}${isDragging ? " dragging" : ""}`}
        style={sheetStyle}
        onAnimationEnd={(event) => {
          if (event.animationName === "pasteSheetIn") setHasEntered(true);
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <span
          className="paste-sheet-handle"
          onPointerCancel={handleDragEnd}
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
        />
        <h3>粘贴你们的聊天记录</h3>
        <textarea
          className="paste-sheet-textarea"
          placeholder="把聊天记录复制粘贴到这里，不用整理格式..."
          rows={6}
          value={chatText}
          onChange={(event) => setChatText(event.target.value)}
        />
        <div className="paste-sheet-actions">
          <button className="paste-sheet-cancel" type="button" onClick={onClose}>
            取消
          </button>
          <button className="paste-sheet-submit" disabled={isBusy} type="button" onClick={() => void onAnalyze()}>
            {isBusy ? "正在分析..." : "发送分析"}
          </button>
        </div>
      </div>
    </section>
  );
}

function LoadingConversation({ loadingStep }: { loadingStep: "extract" | "analyze" | "" }) {
  return (
    <section className="loading-conversation">
      <AiBubble>
        <p>我先快速看一下</p>
        <p>你这个阶段，其实是最容易走错的...</p>
      </AiBubble>
      <TypingBubble />
      <p className="loading-hint">
        {loadingStep === "extract" ? "正在识别聊天截图..." : "正在分析对方回应、你的聊天节奏和潜在风险..."}
      </p>
    </section>
  );
}

function ReportScreen({
  dialogueText,
  extractResult,
  isBusy,
  onBackToCoach,
  onUpload,
  result
}: {
  dialogueText: string;
  extractResult: ExtractResult | null;
  isBusy: boolean;
  onBackToCoach: () => void;
  onUpload: () => void;
  result: AnalyzeResult | null;
}) {
  if (isBusy) return <LoadingConversation loadingStep="analyze" />;
  if (!result) {
    return (
      <section className="empty-state">
        <h2>还没有分析报告</h2>
        <p>发一张聊天截图或粘贴聊天记录，我会帮你判断当前关系状态和下一句怎么回。</p>
        <button type="button" onClick={onBackToCoach}>去分析我的聊天</button>
      </section>
    );
  }
  const firstReply = result.replies[0]?.text || "你先忙你的，不打扰你了，改天再聊。";
  return (
    <section className="report-flow">
      <AiBubble>
        <p>我跟你说实话</p>
        <p>你这个情况不是没机会，是很容易在后面自己聊没的。</p>
      </AiBubble>
      <article className="analysis-card">
        <div className="card-title">
          <span>分析报告</span>
          <em>{extractResult?.source === "ai" ? "截图已识别" : "AI 分析"}</em>
        </div>
        <section className="direct-conclusion">
          <h3>直接结论</h3>
          <p>她现在没有明显主动推进你</p>
          <p>你在加热，她在降速</p>
        </section>
        <section className="risk-card">
          <h3>当前风险</h3>
          <p>如果你继续现在这种聊法，她可能回复越来越慢、话越来越少。</p>
          <ul>
            <li>你会越来越像“维持聊天的人”</li>
            <li>最后容易变成“随缘回你”</li>
          </ul>
        </section>
        <section className="green-card">
          <h3>你现在唯一该做的事</h3>
          <p>{result.strategy}</p>
          <p>等她有有效回应，再继续。</p>
        </section>
        <section className="problem-list">
          <h3>问题分析</h3>
          <p>你在用聊天维持关系，她在顺着回但不投入。</p>
          <strong>这会让你慢慢变成一个：可以聊，但不重要的人。</strong>
        </section>
        <section className="reply-suggestion">
          <h3>下一句建议</h3>
          <blockquote>{firstReply}</blockquote>
          <p>核心是你主动收，而不是被动等。</p>
          <button type="button" onClick={() => navigator.clipboard.writeText(firstReply)}>一键复制回复</button>
        </section>
      </article>
      <AiBubble><p>很多人就是在这个阶段，一着急就聊崩了。</p></AiBubble>
      <ScoreCard result={result} />
      <section className="red-warning">
        <strong>现在是最容易聊崩的阶段</strong>
        <p>前面还可以，后面节奏一乱，就容易直接变备选。你现在就在这个分界点。</p>
      </section>
      <AiBubble>
        <p>如果你自己判断，其实很容易在关键点做错。</p>
        <p>该停的时候不停，该推进的时候又不敢。</p>
      </AiBubble>
      <ConversionCard />
      {dialogueText ? (
        <details className="raw-dialogue">
          <summary>查看识别出的聊天内容</summary>
          <pre>{dialogueText}</pre>
        </details>
      ) : null}
      <button className="secondary-upload" type="button" onClick={onUpload}>再发一张截图</button>
    </section>
  );
}

function ScoreCard({ result }: { result: AnalyzeResult }) {
  const current = result.interestScore;
  return (
    <article className="score-card">
      <h3>聊天掌控力</h3>
      <div className="score-main"><strong>{current}分</strong><span>正在下降</span></div>
      <div className="score-bar"><i style={{ width: `${current}%` }} /></div>
      <div className="score-compare">
        <div><span>继续这样聊</span><b>{Math.max(35, current - 15)}分</b><em>进入冷淡区</em></div>
        <div><span>按建议执行</span><b>{Math.min(88, current + 14)}分</b><em>重新进入推进区</em></div>
      </div>
      <p>你现在其实还没输，但在往错误方向走。</p>
    </article>
  );
}

function ConversionCard() {
  return (
    <article className="conversion-card">
      <h3>接下来才是最关键的阶段</h3>
      <p>你现在如果继续自己判断，很容易在关键节点走错，尤其是节奏。</p>
      <strong>我可以帮你做的不是分析，而是帮你把每一步都走对。</strong>
      <ul>
        <li>这句该不该回，我帮你判断</li>
        <li>想回但怕说错，我帮你改</li>
        <li>什么时候该推进，我提醒你</li>
        <li>哪一步容易掉分，我提前帮你避开</li>
      </ul>
      <div className="price-grid">
        <div><span>体验版</span><b>¥9.9</b><small>单次分析</small></div>
        <div className="recommended"><span>陪跑版（推荐）</span><b>¥99 / 周</b><small>随时发聊天，我帮你一起判断</small></div>
      </div>
      <p className="closing-copy">你现在这个阶段其实还有机会，但窗口不会一直在。</p>
      <button type="button" onClick={() => alert("支付能力待接入：这里将跳转到开通一周聊天陪跑。")}>解锁一周聊天陪跑</button>
      <small>7天内不满意可退款</small>
    </article>
  );
}

function CasesScreen({ onAnalyze }: { onAnalyze: () => void }) {
  return (
    <section className="case-screen">
      <p className="page-subtitle">他们是怎么避免聊崩的</p>
      {caseItems.map(([title, reason], index) => (
        <article className="case-item" key={title}>
          <span>案例{index + 1}</span>
          <h3>{title}</h3>
          <p>原因：{reason}</p>
        </article>
      ))}
      <div className="case-cta">
        <strong>你也可以少走弯路</strong>
        <button type="button" onClick={onAnalyze}>去分析我的聊天</button>
      </div>
    </section>
  );
}

function ProfileScreen({ result }: { result: AnalyzeResult | null }) {
  const currentScore = result?.interestScore ?? 63;
  return (
    <section className="profile-screen">
      <div className="profile-top">
        <div className="profile-user">
          <div className="avatar">匿</div>
          <div><h2>匿名用户</h2><p>已分析3次</p></div>
          <button type="button">开通VIP</button>
        </div>
        <div className="profile-stats">
          <div><strong>3</strong><span>分析次数</span></div>
          <div><strong>78</strong><span>最高评分</span></div>
          <div><strong>下降中</strong><span>当前状态</span></div>
        </div>
      </div>
      <article className="current-advice">
        <strong>当前建议</strong>
        <p>当前状态：下降中</p>
        <p>建议：减少主动找话题，等待有效回应。</p>
      </article>
      <article className="vip-panel">
        <h3>开通会员，解锁完整陪跑</h3>
        <div>
          {["无限次截图分析", "多种回复风格", "关系进展记录", "冷淡修复策略", "关键节点提醒"].map((item) => <span key={item}>{item}</span>)}
        </div>
        <button type="button">立即开通VIP</button>
        <small>7天内不满意可退款</small>
      </article>
      <section className="history-card">
        <h3>历史记录</h3>
        {[`4月28日：${currentScore}分（下降）`, "4月26日：70分（正常）", "4月24日：78分（良好）"].map((item) => (
          <button key={item} type="button">{item}<span>查看</span></button>
        ))}
      </section>
      <section className="menu-list">
        {["我的订单", "我的服务", "再次咨询", "历史报告", "收藏案例", "联系客服", "设置"].map((item) => (
          <button key={item} type="button">{item}<span>›</span></button>
        ))}
      </section>
    </section>
  );
}

function AiBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="ai-row">
      <div className="bot-avatar">
        <Heart size={15} fill="currentColor" strokeWidth={2.4} />
      </div>
      <div className="ai-bubble">{children}</div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="ai-row typing-row">
      <div className="bot-avatar">
        <Heart size={15} fill="currentColor" strokeWidth={2.4} />
      </div>
      <div className="typing-bubble" aria-label="AI 正在输入">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="user-row">
      <div className="user-bubble">{children}</div>
    </div>
  );
}

function BottomCta({ activeTab, onUpload }: { activeTab: TabId; onUpload: () => void }) {
  if (activeTab === "profile") return null;
  return (
    <div className="floating-cta">
      <span>不知道该不该回？发截图我帮你看</span>
      <button type="button" onClick={onUpload}>
        <ImagePlus className="button-icon" />
        发截图
      </button>
    </div>
  );
}

function TabBar({ activeTab, onChange }: { activeTab: TabId; onChange: (tab: TabId) => void }) {
  const iconMap: Record<TabId, React.ReactNode> = {
    coach: <MessageCircle />,
    report: <ClipboardList />,
    cases: <BookOpenText />,
    profile: <UserRound />
  };

  return (
    <nav className="tab-bar">
      {appTabs.map((tab) => (
        <button className={activeTab === tab.id ? "active" : ""} key={tab.id} type="button" onClick={() => onChange(tab.id)}>
          <span className="tab-icon">{iconMap[tab.id]}</span>
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
