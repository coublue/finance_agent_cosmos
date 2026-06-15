import { useEffect, useMemo, useState } from "react";
import type { DatasetManifest, LocalDatasetRecord, LocalDatasetType } from "../../types/marketData";

interface DataBrowserProps {
  manifest: DatasetManifest;
  warnings: string[];
  source: "local-json" | "fallback";
}

type LoadState = "idle" | "loading" | "ready" | "error";

interface PricePoint {
  date: string;
  close?: number | null;
  adjustedClose?: number | null;
}

interface PriceSeries {
  symbol: string;
  points?: PricePoint[];
}

interface MacroObservation {
  date: string;
  value?: number | null;
}

interface MacroSeries {
  name?: string;
  unit?: string;
  interval?: string;
  observations?: MacroObservation[];
}

const typeLabel: Record<LocalDatasetType, string> = {
  price: "价格",
  fundamentals: "公司财务",
  macro: "宏观指标",
  knowledge: "知识库",
  unknown: "未知",
};

export function DataBrowser({ manifest, warnings, source }: DataBrowserProps) {
  const datasets = manifest.datasets ?? [];
  const readyCount = datasets.filter((item) => item.status === "ready" || item.cleaned).length;
  const priceDatasets = datasets.filter((item) => item.type === "price");
  const companyDatasets = datasets.filter((item) => item.type === "fundamentals");
  const macroDatasets = datasets.filter((item) => item.type === "macro");
  const firstPrice = priceDatasets.find((item) => item.cleaned || item.status === "ready") ?? priceDatasets[0];
  const cpiDataset = macroDatasets.find((item) => item.symbol.toUpperCase() === "CPI") ?? macroDatasets[0];
  const pricePath = toPublicPath(firstPrice) ?? "/processed/prices/spy.daily.json";
  const cpiPath = toPublicPath(cpiDataset) ?? "/processed/macro/cpi.json";
  const [priceState, setPriceState] = useState<LoadState>("idle");
  const [priceError, setPriceError] = useState("");
  const [priceSeries, setPriceSeries] = useState<PriceSeries | null>(null);
  const [macroState, setMacroState] = useState<LoadState>("idle");
  const [macroError, setMacroError] = useState("");
  const [macroSeries, setMacroSeries] = useState<MacroSeries | null>(null);

  useEffect(() => {
    let isMounted = true;
    setPriceState("loading");
    setPriceError("");
    fetch(pricePath)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<PriceSeries>;
      })
      .then((payload) => {
        if (!isMounted) return;
        setPriceSeries(payload);
        setPriceState("ready");
      })
      .catch((error) => {
        if (!isMounted) return;
        setPriceSeries(null);
        setPriceState("error");
        setPriceError(error instanceof Error ? error.message : "未知错误");
      });

    return () => {
      isMounted = false;
    };
  }, [pricePath]);

  useEffect(() => {
    let isMounted = true;
    setMacroState("loading");
    setMacroError("");
    fetch(cpiPath)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<MacroSeries>;
      })
      .then((payload) => {
        if (!isMounted) return;
        setMacroSeries(payload);
        setMacroState("ready");
      })
      .catch((error) => {
        if (!isMounted) return;
        setMacroSeries(null);
        setMacroState("error");
        setMacroError(error instanceof Error ? error.message : "未知错误");
      });

    return () => {
      isMounted = false;
    };
  }, [cpiPath]);

  const pricePoints = useMemo(
    () =>
      (priceSeries?.points ?? [])
        .map((point) => ({ date: point.date, value: point.adjustedClose ?? point.close ?? null }))
        .filter((point): point is { date: string; value: number } => typeof point.value === "number" && Number.isFinite(point.value)),
    [priceSeries],
  );
  const recentPricePoints = pricePoints.slice(-60);
  const priceSummary = buildSeriesSummary(pricePoints);

  const macroPoints = useMemo(
    () =>
      (macroSeries?.observations ?? [])
        .map((point) => ({ date: point.date, value: point.value ?? null }))
        .filter((point): point is { date: string; value: number } => typeof point.value === "number" && Number.isFinite(point.value))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [macroSeries],
  );
  const macroSummary = buildSeriesSummary(macroPoints);

  return (
    <section className="main-panel data-browser" aria-label="本地数据浏览">
      <header className="panel-heading data-browser-heading">
        <div>
          <p className="eyebrow">本地数据</p>
          <h1>数据包浏览</h1>
        </div>
        <div className="source-pill">{source === "local-json" ? "本地 JSON" : "内置演示数据"}</div>
      </header>

      <div className="data-overview-grid">
        <MetricCard label="Symbols" value={manifest.symbols.length} helper="已登记的股票、ETF 或指标代码" />
        <MetricCard label="数据集" value={datasets.length} helper="manifest 中登记的本地数据包" />
        <MetricCard label="已清洗" value={readyCount} helper="可被前端或后端直接读取的数据集" />
      </div>

      <div className="data-browser-grid">
        <section className="data-card">
          <div className="data-card-heading">
            <h2>Manifest 摘要</h2>
            <span>{manifest.downloadedAt}</span>
          </div>
          <dl className="manifest-detail-list">
            <div>
              <dt>来源</dt>
              <dd>{manifest.source}</dd>
            </div>
            <div>
              <dt>原始目录</dt>
              <dd>{manifest.rawRoot ?? "等待数据脚本生成"}</dd>
            </div>
            <div>
              <dt>清洗目录</dt>
              <dd>{manifest.processedRoot ?? "等待数据脚本生成"}</dd>
            </div>
            <div>
              <dt>用途边界</dt>
              <dd>{manifest.usage}</dd>
            </div>
          </dl>
        </section>

        <section className="data-card">
          <div className="data-card-heading">
            <h2>可用性分布</h2>
            <span>按数据类型</span>
          </div>
          <div className="availability-list">
            <AvailabilityRow label="价格数据" items={priceDatasets} />
            <AvailabilityRow label="公司财务" items={companyDatasets} />
            <AvailabilityRow label="宏观指标" items={macroDatasets} />
          </div>
        </section>
      </div>

      <div className="data-browser-grid data-visual-grid">
        <section className="data-card price-preview-card">
          <div className="data-card-heading">
            <h2>SPY 日线预览</h2>
            <span>{priceSeries?.symbol ?? firstPrice?.symbol ?? "SPY"}</span>
          </div>
          {priceState === "loading" ? <EmptyState title="正在读取价格数据" body={`数据来源：${pricePath}`} /> : null}
          {priceState === "error" ? (
            <EmptyState title="价格数据暂不可用" body={`未能读取 ${pricePath}：${priceError}。生成 processed 文件后这里会自动显示趋势。`} />
          ) : null}
          {priceState === "ready" && recentPricePoints.length ? (
            <div className="series-preview">
              <Sparkline points={recentPricePoints} label="SPY 最近日线收盘价" />
              <div className="series-stat-grid">
                <SeriesStat label="最新收盘" value={formatDecimal(priceSummary.latest?.value)} />
                <SeriesStat label="起止日期" value={`${priceSummary.first?.date ?? "-"} 至 ${priceSummary.latest?.date ?? "-"}`} />
                <SeriesStat label="观测点" value={`${pricePoints.length} 个`} />
              </div>
              <p>折线使用本地清洗后的日线收盘价，只用于观察数据是否已经接入，不构成价格预测。</p>
            </div>
          ) : null}
          {priceState === "ready" && !recentPricePoints.length ? <EmptyState title="价格文件没有可画的点" body="文件存在，但没有发现有效 close 或 adjustedClose 字段。" /> : null}
        </section>

        <section className="data-card">
          <div className="data-card-heading">
            <h2>CPI 宏观摘要</h2>
            <span>{macroSeries?.interval ?? "monthly"}</span>
          </div>
          {macroState === "loading" ? <EmptyState title="正在读取 CPI 数据" body={`数据来源：${cpiPath}`} /> : null}
          {macroState === "error" ? (
            <EmptyState title="CPI 数据暂不可用" body={`未能读取 ${cpiPath}：${macroError}。生成 processed 宏观文件后这里会自动显示摘要。`} />
          ) : null}
          {macroState === "ready" && macroPoints.length ? (
            <div className="macro-summary">
              <Sparkline points={macroPoints.slice(-72)} label="CPI 最近序列" />
              <div className="series-stat-grid">
                <SeriesStat label="最新值" value={formatDecimal(macroSummary.latest?.value)} />
                <SeriesStat label="时间范围" value={`${macroSummary.first?.date ?? "-"} 至 ${macroSummary.latest?.date ?? "-"}`} />
                <SeriesStat label="观测点" value={`${macroPoints.length} 个`} />
                <SeriesStat label="单位" value={macroSeries?.unit ?? "未标注"} />
              </div>
              <p>{macroSeries?.name ?? "Consumer Price Index"}，用于演示宏观变量如何进入因果解释链。</p>
            </div>
          ) : null}
          {macroState === "ready" && !macroPoints.length ? <EmptyState title="CPI 文件没有有效观测值" body="文件存在，但 value 字段为空或无法解析。" /> : null}
        </section>
      </div>

      <section className="data-card dataset-summary-card">
        <div className="data-card-heading">
          <h2>数据集内容概览</h2>
          <span>{readyCount} 个可用</span>
        </div>
        {datasets.length ? (
          <div className="dataset-summary-grid">
            <DatasetSummary title="价格数据" items={priceDatasets} body="用于观察市场代理资产，例如 SPY 日线走势。" />
            <DatasetSummary title="公司财务" items={companyDatasets} body="用于财务实验室读取三张表和公司概览。" />
            <DatasetSummary title="宏观指标" items={macroDatasets} body="用于因果链中的通胀、利率和增长叙事。" />
          </div>
        ) : (
          <EmptyState title="还没有本地数据清单" body="当前 manifest 没有 datasets 字段。等数据下载与清洗脚本写入 manifest 后，这里会自动显示价格、公司财务和宏观数据状态。" />
        )}
      </section>

      {warnings.length ? (
        <section className="data-card warning-card">
          <div className="data-card-heading">
            <h2>加载提示</h2>
            <span>{warnings.length} 条</span>
          </div>
          <ul>
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}

function toPublicPath(dataset: LocalDatasetRecord | undefined) {
  if (!dataset?.processedPath) return undefined;
  return `/${dataset.processedPath.replace(/^data[\\/]/, "").replaceAll("\\", "/")}`;
}

function buildSeriesSummary(points: { date: string; value: number }[]) {
  return {
    first: points[0],
    latest: points[points.length - 1],
  };
}

function Sparkline({ points, label }: { points: { date: string; value: number }[]; label: string }) {
  const width = 420;
  const height = 128;
  const padding = 12;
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
    <svg className="mini-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <path className="mini-chart-grid" d={`M ${padding} ${height - padding} H ${width - padding}`} />
      <path className="mini-chart-area" d={`${path} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`} />
      <path className="mini-chart-line" d={path} />
    </svg>
  );
}

function SeriesStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="series-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function formatDecimal(value: number | undefined) {
  if (value === undefined) return "待生成";
  return value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
}

function MetricCard({ label, value, helper }: { label: string; value: number; helper: string }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{helper}</p>
    </article>
  );
}

function AvailabilityRow({ label, items }: { label: string; items: LocalDatasetRecord[] }) {
  const ready = items.filter((item) => item.status === "ready" || item.cleaned).length;
  return (
    <div className="availability-row">
      <span>{label}</span>
      <strong>
        {ready}/{items.length}
      </strong>
      <em>{items.length ? "可用 / 总数" : "暂无清单"}</em>
    </div>
  );
}

function DatasetSummary({ title, items, body }: { title: string; items: LocalDatasetRecord[]; body: string }) {
  const ready = items.filter((item) => item.cleaned || item.status === "ready");
  return (
    <article className="dataset-summary-item">
      <span>{title}</span>
      <strong>{ready.length}/{items.length}</strong>
      <p>{body}</p>
      <em>{ready.length ? `已可用：${ready.map((item) => item.symbol).join("、")}` : "等待清洗脚本生成 processed 文件"}</em>
    </article>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      <p>{body}</p>
    </div>
  );
}
