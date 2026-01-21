
export enum AssetType {
  STOCK = 'STOCK',
  BOND = 'BOND',
  FUND = 'FUND'
}

export interface AssetHistoricalData {
  '1M': number[];
  '6M': number[];
  '1Y': number[];
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  type: AssetType;
  quantity: number;
  avgPurchasePrice: number;
  currentPrice: number;
  change: number;
  logoUrl?: string;
  lastUpdated?: string;
  sourceUrl?: string;
  priceHistory?: number[];
  historicalData?: AssetHistoricalData;
}

export interface MarketInsight {
  title: string;
  content: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  recommendation: string;
}

export interface DetailedStockReport {
  symbol: string;
  name: string;
  history12Months: string;
  currentEvents: string[];
  technicalSignals: {
    indicator: string;
    value: string;
    interpretation: string;
  }[];
  futureExpectations: {
    targetPrice: string;
    timeframe: string;
    rationale: string;
  };
  sources: { title: string; uri: string }[];
}

export interface PortfolioSummary {
  totalValue: number;
  totalGain: number;
  gainPercentage: number;
}
