interface DisclaimerProps {
  source?: "local-json" | "fallback";
  usage?: string;
}

export function Disclaimer({ source = "fallback", usage }: DisclaimerProps) {
  const sourceLabel = source === "local-json" ? "当前优先使用本地 JSON 数据。" : "当前使用内置演示数据作为兜底。";

  return (
    <aside className="disclaimer" role="note">
      <strong>免责声明</strong>
      <span>
        本原型仅用于金融教育、研究和作品集演示，不提供投资、法律、税务、交易、买入、卖出或持有建议。
        {sourceLabel}
        {usage ? ` ${usage}` : ""}
      </span>
    </aside>
  );
}
