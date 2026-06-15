export interface CompanyFinancials {
  symbol: string;
  source?: string;
  normalizedAt?: string;
  profile?: CompanyProfile;
  incomeStatement?: FinancialReport[];
  balanceSheet?: FinancialReport[];
  cashFlow?: FinancialReport[];
  earnings?: FinancialReport[];
  rawFunctions?: string[];
}

export interface CompanyProfile {
  name?: string;
  symbol?: string;
  exchange?: string;
  currency?: string;
  country?: string;
  sector?: string;
  industry?: string;
  description?: string;
  marketCapitalization?: number | string;
  peRatio?: number | string;
  pegRatio?: number | string;
  dividendYield?: number | string;
  profitMargin?: number | string;
  beta?: number | string;
}

export type FinancialReport = Record<string, string | number | null | undefined>;
