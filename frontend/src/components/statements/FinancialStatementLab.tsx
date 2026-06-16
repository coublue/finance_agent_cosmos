import { useEffect, useMemo, useState } from "react";
import type { CompanyFinancials, FinancialReport } from "../../types/financials";
import type { DatasetManifest, LocalDatasetRecord } from "../../types/marketData";
import { formatFinancialAmount } from "../../lib/formatters";
import { DataSourceBadge } from "../shared/DataSourceBadge";
import { CompanyComparisonPanel } from "./CompanyComparisonPanel";

interface FinancialStatementLabProps {
  manifest: DatasetManifest;
}

type LoadState = "idle" | "loading" | "ready" | "error";

const fallbackPath = "/processed/companies/aapl.financials.json";

export function FinancialStatementLab({ manifest }: FinancialStatementLabProps) {
  const companyDatasets = useMemo(
    () => (manifest.datasets ?? []).filter((item) => item.type === "fundamentals"),
    [manifest.datasets],
  );
  const [selectedSymbol, setSelectedSymbol] = useState(companyDatasets[0]?.symbol ?? "AAPL");
  const [comparisonSymbol, setComparisonSymbol] = useState(companyDatasets[1]?.symbol ?? companyDatasets[0]?.symbol ?? "MSFT");
  const [financials, setFinancials] = useState<CompanyFinancials | null>(null);
  const [comparisonFinancials, setComparisonFinancials] = useState<CompanyFinancials | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [comparisonLoadState, setComparisonLoadState] = useState<LoadState>("idle");
  const [error, setError] = useState("");
  const [comparisonError, setComparisonError] = useState("");

  const selectedDataset = companyDatasets.find((item) => item.symbol === selectedSymbol);
  const comparisonDataset = companyDatasets.find((item) => item.symbol === comparisonSymbol);
  const comparisonOptions = useMemo(() => {
    const otherCompanies = companyDatasets.filter((item) => item.symbol !== selectedSymbol);
    return (otherCompanies.length ? otherCompanies : companyDatasets).map((item) => ({ symbol: item.symbol }));
  }, [companyDatasets, selectedSymbol]);

  useEffect(() => {
    const firstReadySymbol = companyDatasets[0]?.symbol;
    if (firstReadySymbol && !companyDatasets.some((item) => item.symbol === selectedSymbol)) {
      setSelectedSymbol(firstReadySymbol);
    }
  }, [companyDatasets, selectedSymbol]);

  useEffect(() => {
    if (!companyDatasets.length) return;
    const fallbackComparison = companyDatasets.find((item) => item.symbol !== selectedSymbol)?.symbol ?? companyDatasets[0]?.symbol;
    if (fallbackComparison && (!companyDatasets.some((item) => item.symbol === comparisonSymbol) || comparisonSymbol === selectedSymbol)) {
      setComparisonSymbol(fallbackComparison);
    }
  }, [companyDatasets, comparisonSymbol, selectedSymbol]);

  useEffect(() => {
    let isMounted = true;
    const path = toPublicPath(selectedDataset) ?? fallbackPath;

    setLoadState("loading");
    setError("");

    fetch(path)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<CompanyFinancials>;
      })
      .then((payload) => {
        if (!isMounted) return;
        setFinancials(payload);
        setLoadState("ready");
      })
      .catch((loadError) => {
        if (!isMounted) return;
        setFinancials(null);
        setLoadState("error");
        setError(loadError instanceof Error ? loadError.message : "未知错误");
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDataset]);

  useEffect(() => {
    if (!comparisonDataset) return;
    let isMounted = true;
    const path = toPublicPath(comparisonDataset);

    if (!path) {
      setComparisonFinancials(null);
      setComparisonLoadState("error");
      setComparisonError("缺少 processedPath");
      return;
    }

    setComparisonLoadState("loading");
    setComparisonError("");

    fetch(path)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<CompanyFinancials>;
      })
      .then((payload) => {
        if (!isMounted) return;
        setComparisonFinancials(payload);
        setComparisonLoadState("ready");
      })
      .catch((loadError) => {
        if (!isMounted) return;
        setComparisonFinancials(null);
        setComparisonLoadState("error");
        setComparisonError(loadError instanceof Error ? loadError.message : "未知错误");
      });

    return () => {
      isMounted = false;
    };
  }, [comparisonDataset]);

  const profile = financials?.profile;
  const latestIncome = latestReport(financials?.incomeStatement);
  const latestBalance = latestReport(financials?.balanceSheet);
  const latestCashFlow = latestReport(financials?.cashFlow);
  const signals = buildRiskSignals(financials);
  const chartSeries = buildFinancialChartSeries(financials);

  return (
    <section className="main-panel statement-lab" aria-label="财务报表实验室">
      <header className="panel-heading statement-heading">
        <div>
          <p className="eyebrow">财务报表实验室</p>
          <h1>{profile?.name ?? selectedSymbol} 的三张表关系</h1>
          <div className="company-chip-row" aria-label="可用公司">
            {companyDatasets.length ? (
              companyDatasets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.symbol === selectedSymbol ? "selected" : ""}
                  onClick={() => setSelectedSymbol(item.symbol)}
                >
                  {item.symbol}
                  <DataSourceBadge dataset={item} manifest={manifest} compact />
                </button>
              ))
            ) : (
              <span>AAPL</span>
            )}
          </div>
        </div>
      </header>

      {loadState === "loading" ? <InlineNotice title="正在读取本地财务数据" body="优先读取 data/processed/companies 下的本地 JSON。" /> : null}
      {loadState === "error" ? (
        <InlineNotice title="没有读到公司财务文件" body={`当前文件无法加载：${error}。请先运行 Alpha Vantage 清洗脚本生成 processed 文件。`} />
      ) : null}

      <div className="statement-grid">
        <section className="statement-profile">
          <div>
            <DataSourceBadge
              dataset={selectedDataset}
              manifest={manifest}
              source={financials?.source}
              timestamp={financials?.normalizedAt}
            />
            <h2>{profile?.name ?? "公司概览待生成"}</h2>
            <p>{profile?.description ?? "当前只发现公司代码，暂未生成业务描述。运行 OVERVIEW 清洗后这里会展示公司简介。"}</p>
          </div>
          <dl>
            <Fact label="代码" value={profile?.symbol ?? financials?.symbol ?? selectedSymbol} />
            <Fact label="交易所" value={profile?.exchange} />
            <Fact label="行业" value={profile?.industry} />
            <Fact label="国家/地区" value={profile?.country} />
          </dl>
        </section>

        <section className="statement-metrics">
          <Metric label="收入" value={pickNumber(latestIncome, ["totalRevenue", "revenue"])} helper="来自利润表，衡量业务规模。" />
          <Metric label="净利润" value={pickNumber(latestIncome, ["netIncome"])} helper="收入扣除成本、费用和税费后的结果。" />
          <Metric label="经营现金流" value={pickNumber(latestCashFlow, ["operatingCashflow", "operatingCashFlow"])} helper="主营业务实际产生的现金。" />
          <Metric label="总资产" value={pickNumber(latestBalance, ["totalAssets"])} helper="资产负债表左侧，代表公司控制的资源。" />
          <Metric label="总负债" value={pickNumber(latestBalance, ["totalLiabilities", "totalLiabilitiesNetMinorityInterest"])} helper="资产负债表右侧的债务和义务。" />
          <Metric label="股东权益" value={pickNumber(latestBalance, ["totalShareholderEquity", "totalStockholderEquity"])} helper="资产减负债后的归属股东部分。" />
        </section>
      </div>

      <div className="statement-grid lower">
        <section className="statement-card">
          <h2>三张表如何连起来</h2>
          <div className="statement-flow">
            <FlowStep title="利润表" body="先看公司是否赚钱：收入、成本、费用最终形成净利润。" />
            <FlowStep title="现金流量表" body="再看利润有没有变成现金：经营现金流能检验盈利质量。" />
            <FlowStep title="资产负债表" body="最后看钱留下了什么结构：资产、负债和股东权益共同决定财务韧性。" />
          </div>
        </section>

        <section className="statement-card">
          <h2>教育型风险信号</h2>
          <div className="signal-list">
            {signals.map((signal) => (
              <article key={signal.title} className={`signal-card ${signal.level}`}>
                <strong>{signal.title}</strong>
                <p>{signal.body}</p>
              </article>
            ))}
          </div>
          <p className="statement-disclaimer">这些信号只用于学习财务报表阅读方法，不构成买入、卖出或持有建议。</p>
        </section>
      </div>

      <section className="statement-card statement-chart-card">
        <h2>指标趋势预览</h2>
        {chartSeries.length ? (
          <div className="statement-chart-grid">
            {chartSeries.map((series) => (
              <article key={series.label} className={`statement-chart-item ${series.tone}`}>
                <div>
                  <strong>{series.label}</strong>
                  <span>{series.points[0]?.date ?? "-"} 至 {series.points[series.points.length - 1]?.date ?? "-"}</span>
                </div>
                <MiniLineChart points={series.points} />
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>三张表明细待生成</strong>
            <p>当前本地 AAPL 文件主要来自 OVERVIEW，公司概览可用，但利润表、资产负债表和现金流量表还没有多期明细。生成 INCOME_STATEMENT、BALANCE_SHEET、CASH_FLOW 后，这里会显示收入、净利润、经营现金流、资产和负债的趋势预览。</p>
          </div>
        )}
      </section>

      <CompanyComparisonPanel
        primaryFinancials={financials}
        comparisonFinancials={comparisonFinancials}
        primarySymbol={selectedSymbol}
        comparisonSymbol={comparisonSymbol}
        comparisonOptions={comparisonOptions}
        comparisonLoadState={comparisonLoadState}
        comparisonError={comparisonError}
        onComparisonSymbolChange={setComparisonSymbol}
      />
    </section>
  );
}

function toPublicPath(dataset: LocalDatasetRecord | undefined) {
  if (!dataset?.processedPath) return undefined;
  return `/${dataset.processedPath.replace(/^data[\\/]/, "").replaceAll("\\", "/")}`;
}

function latestReport(reports: FinancialReport[] | undefined) {
  return reports?.[0];
}

function pickNumber(report: FinancialReport | undefined, keys: string[]) {
  for (const key of keys) {
    const value = report?.[key];
    const parsed = toNumber(value);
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

function Metric({ label, value, helper }: { label: string; value: number | undefined; helper: string }) {
  return (
    <article className={value === undefined ? "statement-metric empty" : "statement-metric"}>
      <span>{label}</span>
      <strong>{formatFinancialAmount(value)}</strong>
      <p>{value === undefined ? "当前本地文件还没有这个字段。" : helper}</p>
    </article>
  );
}

function Fact({ label, value }: { label: string; value?: string | number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "待生成"}</dd>
    </div>
  );
}

function FlowStep({ title, body }: { title: string; body: string }) {
  return (
    <article>
      <strong>{title}</strong>
      <p>{body}</p>
    </article>
  );
}

function InlineNotice({ title, body }: { title: string; body: string }) {
  return (
    <div className="statement-notice" role="status">
      <strong>{title}</strong>
      <span>{body}</span>
    </div>
  );
}

function buildFinancialChartSeries(financials: CompanyFinancials | null) {
  const series = [
    buildReportSeries("收入", financials?.incomeStatement, ["totalRevenue", "revenue"], "teal"),
    buildReportSeries("净利润", financials?.incomeStatement, ["netIncome"], "amber"),
    buildReportSeries("经营现金流", financials?.cashFlow, ["operatingCashflow", "operatingCashFlow"], "violet"),
    buildReportSeries("总资产", financials?.balanceSheet, ["totalAssets"], "green"),
    buildReportSeries("总负债", financials?.balanceSheet, ["totalLiabilities", "totalLiabilitiesNetMinorityInterest"], "red"),
  ];
  return series.filter(
    (item): item is {
      label: string;
      points: { date: string; value: number }[];
      tone: string;
    } => Boolean(item && item.points.length >= 2),
  );
}

function buildReportSeries(
  label: string,
  reports: FinancialReport[] | undefined,
  keys: string[],
  tone: string,
) {
  const points = (reports ?? [])
    .map((report) => {
      const fiscalDate = report.fiscalDateEnding ?? report.reportedDate ?? report.date;
      const date = typeof fiscalDate === "string" ? fiscalDate : "";
      const value = pickNumber(report, keys);
      return date && value !== undefined ? { date, value } : null;
    })
    .filter((point): point is { date: string; value: number } => Boolean(point))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-6);

  return points.length >= 2 ? { label, points, tone } : null;
}

function MiniLineChart({ points }: { points: { date: string; value: number }[] }) {
  const width = 360;
  const height = 120;
  const padding = 14;
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const path = points
    .map((point, index) => {
      const x = padding + (index / Math.max(points.length - 1, 1)) * (width - padding * 2);
      const y = height - padding - ((point.value - min) / range) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");

  return (
    <div className="mini-line-wrap">
      <svg className="mini-finance-line" viewBox={`0 0 ${width} ${height}`} aria-label="财务指标趋势线">
        <path className="mini-line-axis" d={`M ${padding} ${height - padding} H ${width - padding}`} />
        <path className="mini-line-fill" d={`${path} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`} />
        <path className="mini-line-stroke" d={path} />
      </svg>
      <div className="mini-chart-years">
        {points.map((point, index) => (
          <em key={point.date}>{index % 2 === 0 || index === points.length - 1 ? point.date.slice(0, 4) : ""}</em>
        ))}
      </div>
    </div>
  );
}

function buildRiskSignals(financials: CompanyFinancials | null) {
  const income = latestReport(financials?.incomeStatement);
  const balance = latestReport(financials?.balanceSheet);
  const cashFlow = latestReport(financials?.cashFlow);
  const netIncome = pickNumber(income, ["netIncome"]);
  const operatingCashFlow = pickNumber(cashFlow, ["operatingCashflow", "operatingCashFlow"]);
  const liabilities = pickNumber(balance, ["totalLiabilities", "totalLiabilitiesNetMinorityInterest"]);
  const assets = pickNumber(balance, ["totalAssets"]);
  const profileMargin = toNumber(financials?.profile?.profitMargin);

  return [
    {
      title: "利润与现金流是否背离",
      level: netIncome !== undefined && operatingCashFlow !== undefined && operatingCashFlow < netIncome ? "warning" : "neutral",
      body:
        netIncome === undefined || operatingCashFlow === undefined
          ? "当前本地文件还没有利润表或现金流量表明细，暂时不能判断盈利是否真正变成现金。"
          : operatingCashFlow < netIncome
            ? "经营现金流低于净利润，学习时应继续追问应收、库存、一次性项目等因素。"
            : "经营现金流没有明显低于净利润，盈利质量需要结合更多期间继续观察。",
    },
    {
      title: "负债压力是否偏高",
      level: assets !== undefined && liabilities !== undefined && liabilities / assets > 0.7 ? "warning" : "neutral",
      body:
        assets === undefined || liabilities === undefined
          ? "当前缺少资产和负债明细，等 BALANCE_SHEET 数据生成后可以计算负债占资产比例。"
          : `负债约占资产的 ${(liabilities / assets).toLocaleString("zh-CN", { style: "percent", maximumFractionDigits: 1 })}，需要结合行业模式和现金流稳定性理解。`,
    },
    {
      title: "利润率变化是否需要解释",
      level: "neutral",
      body:
        profileMargin === undefined
          ? "当前没有利润率字段，等利润表多期数据生成后可以比较毛利率、经营利润率和净利率变化。"
          : `公司概览显示利润率约为 ${profileMargin.toLocaleString("zh-CN", { style: "percent", maximumFractionDigits: 1 })}，但还需要多期利润表才能判断趋势。`,
    },
  ];
}
