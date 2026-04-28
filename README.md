# EasyDate

恋爱聊天分析 + AI 回复助手 MVP。

## 功能

- 上传聊天截图或粘贴聊天文本
- 分析对方可能情绪、潜台词、关系阶段和回复风险
- 生成 3 条可直接复制的回复建议
- 未配置 API Key 时使用本地示例分析，方便直接运行
- 配置 `AI_API_KEY` 后通过 OpenAI 兼容接口支持截图理解和 AI 生成

## 快速开始

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

## 接入真实 AI

复制环境变量文件：

```bash
cp .env.example .env.local
```

然后填写：

```bash
AI_API_KEY=你的阿里云百炼_API_Key
AI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
AI_MODEL=qwen-vl-plus
```

不填写也可以运行，只是会使用本地模拟分析。

当前默认推荐阿里云百炼 / 通义千问视觉模型，因为它支持截图直接分析。接口采用 OpenAI 兼容的 `/chat/completions` 格式，后续也可以切换到豆包、DeepSeek 等兼容服务。

## 技术栈

- Next.js App Router
- React
- TypeScript
- API Route + OpenAI 兼容 Chat Completions API

## 后续可扩展

- 增加用户登录、次数限制和会员计费
- 增加敏感信息自动脱敏
- 增加历史分析记录
- 增加更多国内模型适配，如豆包、DeepSeek
- 增加 OCR 管线来降低图片分析成本
