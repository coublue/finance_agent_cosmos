# Alpha Vantage 本地数据集

本项目把 Alpha Vantage 作为构建期数据来源。运行时功能应优先读取 `data/processed` 下的本地 JSON，而不是在页面或 API 请求过程中直接调用 Alpha Vantage。

## 原始数据

原始响应保存在：

```text
data/raw/alpha-vantage
```

主要子目录：

- `prices`：价格时间序列，例如 `SPY_TIME_SERIES_DAILY.json`。
- `fundamentals`：公司概览和财务报表，例如 `AAPL_OVERVIEW.json`。
- `macro`：宏观指标，例如 `CPI.json`。

下载脚本：

```text
backend/app/scripts/download_alpha_vantage.py
```

脚本行为：

- 从 `.env` 读取 `ALPHA_VANTAGE_API_KEY`。
- 默认跳过已经存在的原始文件。
- 支持 `--force` 强制刷新。
- 将请求状态写入 `data/raw/alpha-vantage/download_status.json`。
- 不打印 API key。
- Alpha Vantage 返回的 `Note`、`Information`、`Error Message` 会被记录为限流或错误状态。

示例：

```powershell
python backend/app/scripts/download_alpha_vantage.py --symbols SPY,QQQ --functions TIME_SERIES_DAILY --interval 15
```

## 清洗后数据

规范化脚本：

```text
backend/app/scripts/normalize_alpha_vantage.py
```

它会把原始文件转换到：

- `data/processed/prices`
- `data/processed/companies`
- `data/processed/macro`
- `data/manifest.json`

示例：

```powershell
python backend/app/scripts/normalize_alpha_vantage.py
```

规范化脚本会容忍缺失字段，并跳过包含 Alpha Vantage 限流说明或错误信息的 payload。

## 当前 V1 数据状态

V1 已经可以演示：

- SPY 日线价格。
- CPI 宏观数据。
- AAPL 财务数据。
- 若干本地 demo 公司财务包。

需要注意：除 AAPL 外，部分公司财务包是为了前端财务实验室切换体验而生成的本地演示数据，不是对应公司的真实 Alpha Vantage 原始财报。

## 安全要求

- API key 只能保存在 `.env` 或本机私有文件中。
- 不要把 `.env`、`Alpha vantage api key.txt` 或任何密钥文本提交到 Git。
- `manifest.json` 不应包含真实 API key。
