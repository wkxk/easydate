export const mobileFirstScreens = [
  {
    id: "coach",
    title: "AI 教练",
    purpose: "截图、粘贴聊天、确认识别内容、生成分析报告的主流程入口。"
  },
  {
    id: "history",
    title: "历史记录",
    purpose: "按时间查看每次分析、复制过的回复和后续反馈。"
  },
  {
    id: "relations",
    title: "关系档案",
    purpose: "按聊天对象沉淀阶段、偏好、风险和推进建议。"
  },
  {
    id: "profile",
    title: "我的",
    purpose: "登录、会员、次数包、订单和隐私设置。"
  }
] as const;

export const apiBoundaries = [
  {
    route: "/api/extract",
    owner: "analysis",
    appEquivalent: "POST /v1/conversations/extract",
    responsibility: "只做截图识别和角色校正，返回可编辑的 me/opponent 对话。"
  },
  {
    route: "/api/analyze",
    owner: "analysis",
    appEquivalent: "POST /v1/conversations/analyze",
    responsibility: "只基于用户确认后的文本生成分析报告和回复建议。"
  },
  {
    route: "/api/relations",
    owner: "relationProfile",
    appEquivalent: "GET/POST /v1/relations",
    responsibility: "后续用于管理不同女生/对象的长期关系档案。"
  },
  {
    route: "/api/orders",
    owner: "payment",
    appEquivalent: "POST /v1/orders",
    responsibility: "后续用于次数包、单次高级分析和会员订阅。"
  }
] as const;

export const appMigrationPrinciples = [
  "Web/H5 页面优先按手机屏宽设计，组件命名贴近 App Screen。",
  "AI 能力通过 API 边界暴露，后续 Expo App 复用同一后端。",
  "截图识别和文本分析拆分，方便未来异步队列、缓存和成本控制。",
  "关系档案、历史记录、支付权益先建领域模型，数据库落地时再接 Prisma。"
] as const;
