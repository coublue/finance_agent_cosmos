import type { CompanyFinancials, FinancialReport } from "../../types/financials";
import { formatFinancialAmount, formatFinancialRatio } from "../../lib/formatters";

interface CompanyComparisonPanelProps {
  primaryFinancials: CompanyFinancials | null;
  comparisonFinancials: CompanyFinancials | null;
  primarySymbol: string;
  comparisonSymbol: string;
  comparisonOptions: Array<{ symbol: string; name?: string }>;
  comparisonLoadState: "idle" | "loading" | "ready" | "error";
  comparisonError?: string;
  onComparisonSymbolChange: (symbol: string) => void;
}

interface ComparisonMetric {
  key: string;
  label: string;
  kind: "amount" | "ratio" | "coverage";
  primaryValue: number | string | undefined;
  comparisonValue: number | string | undefined;
  note: string;
}

export function CompanyComparisonPanel({
  primaryFinancials,
  comparisonFinancials,
  primarySymbol,
  comparisonSymbol,
  comparisonOptions,
  comparisonLoadState,
  comparisonError,
  onComparisonSymbolChange,
}: CompanyComparisonPanelProps) {
  const primaryLabel = primaryFinancials?.profile?.name ?? primarySymbol;
  const comparisonLabel = comparisonFinancials?.profile?.name ?? comparisonSymbol;
  const metrics = buildComparisonMetrics(primaryFinancials, comparisonFinancials);
  const insightItems = buildStructureInsights(metrics, primarySymbol, comparisonSymbol);

  return (
    <section className="statement-card company-comparison-panel">
      <div className="comparison-header">
        <div>
          <span className="source-pill">轻量对比</span>
          <h2>公司财务结构对比</h2>
          <p>选择第二家公司，观察规模、利润转化、现金流和资本结构的差异。这里仅用于财务学习，不构成买入、卖出或持有建议。</p>
        </div>
        <label className="comparison-select">
          <span>第二家公司</span>
          <select
            value={comparisonOptions.length ? comparisonSymbol : ""}
            onChange={(event) => onComparisonSymbolChange(event.target.value)}
            disabled={!comparisonOptions.length}
          >
            {comparisonOptions.length ? (
              comparisonOptions.map((option) => (
                <option key={option.symbol} value={option.symbol}>
                  {option.symbol}
                  {option.name ? ` - ${option.name}` : ""}
                </option>
              ))
            ) : (
              <option value="">暂无可对比公司</option>
            )}
          </select>
        </label>
      </div>

      {comparisonLoadState === "loading" ? (
        <div className="comparison-status" role="status">
          正在读取 {comparisonSymbol} 的本地财务数据。
        </div>
      ) : null}
      {comparisonLoadState === "error" ? (
        <div className="comparison-status warning" role="status">
          {comparisonSymbol} 数据读取失败：{comparisonError ?? "未知错误"}。
        </div>
      ) : null}

      <div className="comparison-table" role="table" aria-label={`${primarySymbol} 与 ${comparisonSymbol} 财务结构对比`}>
        <div className="comparison-row comparison-row-head" role="row">
          <span role="columnheader">指标</span>
          <strong role="columnheader">{primaryLabel}</strong>
          <strong role="columnheader">{comparisonLabel}</strong>
          <span role="columnheader">学习观察</span>
        </div>
        {metrics.map((metric) => (
          <div key={metric.key} className="comparison-row" role="row">
            <span role="cell">{metric.label}</span>
            <strong role="cell">{formatComparisonValue(metric.primaryValue, metric.kind)}</strong>
            <strong role="cell">{formatComparisonValue(metric.comparisonValue, metric.kind)}</strong>
            <em role="cell">{metric.note}</em>
          </div>
        ))}
      </div>

      <div className="comparison-insights" aria-label="结构差异解读">
        {insightItems.map((item) => (
          <article key={item.title}>
            <strong>{item.title}</strong>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function buildComparisonMetrics(
  primaryFinancials: CompanyFinancials | null,
  comparisonFinancials: CompanyFinancials | null,
): ComparisonMetric[] {
  const primaryIncome = latestReport(primaryFinancials?.incomeStatement);
  const primaryBalance = latestReport(primaryFinancials?.balanceSheet);
  const primaryCashFlow = latestReport(primaryFinancials?.cashFlow);
  const comparisonIncome = latestReport(comparisonFinancials?.incomeStatement);
  const comparisonBalance = latestReport(comparisonFinancials?.balanceSheet);
  const comparisonCashFlow = latestReport(comparisonFinancials?.cashFlow);
  const primaryRevenue = pickNumber(primaryIncome, ["totalRevenue", "revenue"]);
  const comparisonRevenue = pickNumber(comparisonIncome, ["totalRevenue", "revenue"]);
  const primaryGrossProfit = pickNumber(primaryIncome, ["grossProfit"]);
  const comparisonGrossProfit = pickNumber(comparisonIncome, ["grossProfit"]);
  const primaryNetIncome = pickNumber(primaryIncome, ["netIncome"]);
  const comparisonNetIncome = pickNumber(comparisonIncome, ["netIncome"]);
  const primaryAssets = pickNumber(primaryBalance, ["totalAssets"]);
  const comparisonAssets = pickNumber(comparisonBalance, ["totalAssets"]);
  const primaryLiabilities = pickNumber(primaryBalance, ["totalLiabilities", "totalLiabilitiesNetMinorityInterest"]);
  const comparisonLiabilities = pickNumber(comparisonBalance, ["totalLiabilities", "totalLiabilitiesNetMinorityInterest"]);

  return [
    {
      key: "revenue",
      label: "收入",
      kind: "amount",
      primaryValue: primaryRevenue,
      comparisonValue: comparisonRevenue,
      note: describeAmountDifference(primaryRevenue, comparisonRevenue, "业务规模"),
    },
    {
      key: "net-income",
      label: "净利润",
      kind: "amount",
      primaryValue: primaryNetIncome,
      comparisonValue: comparisonNetIncome,
      note: describeAmountDifference(primaryNetIncome, comparisonNetIncome, "利润留存"),
    },
    {
      key: "operating-cash-flow",
      label: "经营现金流",
      kind: "amount",
      primaryValue: pickNumber(primaryCashFlow, ["operatingCashflow", "operatingCashFlow"]),
      comparisonValue: pickNumber(comparisonCashFlow, ["operatingCashflow", "operatingCashFlow"]),
      note: "观察利润是否能转化为主营业务现金。",
    },
    {
      key: "gross-margin",
      label: "毛利率",
      kind: "ratio",
      primaryValue: ratio(primaryGrossProfit, primaryRevenue),
      comparisonValue: ratio(comparisonGrossProfit, comparisonRevenue),
      note: "反映收入扣除直接成本后的空间。",
    },
    {
      key: "assets",
      label: "资产",
      kind: "amount",
      primaryValue: primaryAssets,
      comparisonValue: comparisonAssets,
      note: describeAmountDifference(primaryAssets, comparisonAssets, "资源基础"),
    },
    {
      key: "liabilities",
      label: "负债",
      kind: "amount",
      primaryValue: primaryLiabilities,
      comparisonValue: comparisonLiabilities,
      note: "结合资产一起看融资结构，而不是孤立判断。",
    },
    {
      key: "equity",
      label: "股东权益",
      kind: "amount",
      primaryValue: pickNumber(primaryBalance, ["totalShareholderEquity", "totalStockholderEquity"]),
      comparisonValue: pickNumber(comparisonBalance, ["totalShareholderEquity", "totalStockholderEquity"]),
      note: "资产扣除负债后的账面归属部分。",
    },
    {
      key: "debt-to-assets",
      label: "资产负债率",
      kind: "ratio",
      primaryValue: ratio(primaryLiabilities, primaryAssets),
      comparisonValue: ratio(comparisonLiabilities, comparisonAssets),
      note: "用于学习资本结构差异，需结合行业和现金流稳定性。",
    },
    {
      key: "coverage",
      label: "最近年度覆盖",
      kind: "coverage",
      primaryValue: coverageLabel(primaryFinancials),
      comparisonValue: coverageLabel(comparisonFinancials),
      note: "覆盖越完整，三张表之间的交叉验证越方便。",
    },
  ];
}

function buildStructureInsights(metrics: ComparisonMetric[], primarySymbol: string, comparisonSymbol: string) {
  const grossMargin = metrics.find((metric) => metric.key === "gross-margin");
  const debtToAssets = metrics.find((metric) => metric.key === "debt-to-assets");
  const revenue = metrics.find((metric) => metric.key === "revenue");

  return [
    {
      title: "规模差异",
      body: describePair(revenue?.primaryValue, revenue?.comparisonValue, primarySymbol, comparisonSymbol, "收入体量"),
    },
    {
      title: "利润结构",
      body: describePair(grossMargin?.primaryValue, grossMargin?.comparisonValue, primarySymbol, comparisonSymbol, "毛利率"),
    },
    {
      title: "资本结构",
      body: describePair(debtToAssets?.primaryValue, debtToAssets?.comparisonValue, primarySymbol, comparisonSymbol, "资产负债率"),
    },
  ];
}

function latestReport(reports: FinancialReport[] | undefined) {
  return reports?.[0];
}

function pickNumber(report: FinancialReport | undefined, keys: string[]) {
  for (const key of keys) {
    const parsed = toNumber(report?.[key]);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

function toNumber(value: string | number | null | undefined) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function ratio(numerator: number | undefined, denominator: number | undefined) {
  if (numerator === undefined || denominator === undefined || denominator === 0) return undefined;
  return numerator / denominator;
}

function formatComparisonValue(value: number | string | undefined, kind: ComparisonMetric["kind"]) {
  if (typeof value === "string") return value;
  if (kind === "ratio") return formatFinancialRatio(value);
  if (kind === "coverage") return value ?? "待生成";
  return formatFinancialAmount(value);
}

function describeAmountDifference(primary: number | undefined, comparison: number | undefined, label: string) {
  if (primary === undefined || comparison === undefined) return "至少一家公司缺少该字段，暂不比较。";
  if (primary === comparison) return `${label}接近，可继续比较利润率和现金流质量。`;
  return primary > comparison ? `当前公司${label}更大，适合继续看效率指标。` : `第二家公司${label}更大，适合继续看效率指标。`;
}

function describePair(
  primary: number | string | undefined,
  comparison: number | string | undefined,
  primarySymbol: string,
  comparisonSymbol: string,
  label: string,
) {
  if (typeof primary !== "number" || typeof comparison !== "number") {
    return `${label}需要两家公司都有可读字段后再解释，目前先关注数据覆盖情况。`;
  }
  if (Math.abs(primary - comparison) < Math.max(Math.abs(primary), Math.abs(comparison), 1) * 0.03) {
    return `${primarySymbol} 与 ${comparisonSymbol} 的${label}接近，学习时可把注意力放到现金流和资产结构。`;
  }
  return primary > comparison
    ? `${primarySymbol} 的${label}高于 ${comparisonSymbol}，这说明两者在业务模式或融资结构上可能不同。`
    : `${comparisonSymbol} 的${label}高于 ${primarySymbol}，这说明两者在业务模式或融资结构上可能不同。`;
}

function coverageLabel(financials: CompanyFinancials | null) {
  if (!financials) return "待读取";
  const latestDate =
    latestReport(financials.incomeStatement)?.fiscalDateEnding ??
    latestReport(financials.balanceSheet)?.fiscalDateEnding ??
    latestReport(financials.cashFlow)?.fiscalDateEnding;
  const covered = [
    financials.incomeStatement?.length ? "利润表" : "",
    financials.balanceSheet?.length ? "资产负债表" : "",
    financials.cashFlow?.length ? "现金流量表" : "",
  ].filter(Boolean);
  return `${latestDate ?? "年度待生成"} · ${covered.length}/3`;
}
