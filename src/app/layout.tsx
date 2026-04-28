import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "EasyDate",
  description: "恋爱聊天分析与 AI 回复助手"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
