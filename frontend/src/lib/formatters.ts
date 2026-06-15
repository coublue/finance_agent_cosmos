import type { ConceptNode } from "../types/concept";

export const percent = (value: number) => `${Math.round(value * 100)}%`;

export const domainLabel = (domain?: string) =>
  ({
    macro: "宏观经济",
    equity: "股票与估值",
    bonds: "债券与利率",
    statements: "财务报表",
    risk: "风险管理",
    events: "市场事件",
  })[domain ?? ""] ?? domain ?? "未分类";

export const difficultyLabel = (difficulty: ConceptNode["difficulty"]) =>
  ({
    Intro: "入门",
    Core: "核心",
    Advanced: "进阶",
  })[difficulty];

export const dataRefLabel = (value?: string) =>
  value
    ?.replace(/^local:\s*/, "本地：")
    .replace(/^policy:\s*education-only$/, "规则：仅教育用途")
    .replace("processed/", "已处理/")
    .replace("raw/alpha-vantage/", "原始数据/")
    .replace("macro/", "宏观数据/")
    .replace("prices/", "价格数据/")
    .replace("companies/", "公司数据/") ?? "本地知识库";
