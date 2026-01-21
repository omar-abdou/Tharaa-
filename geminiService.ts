
import { GoogleGenAI, Type } from "@google/genai";
import { MarketInsight, AssetType, DetailedStockReport, AssetHistoricalData } from './types';

// Dynamic AI initialization to pick up environment variable changes
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface LivePriceUpdate {
  symbol: string;
  price: number;
  change: number;
  sourceUrl?: string;
  lastUpdated?: string;
  priceHistory?: number[];
}

export interface SearchResult {
  symbol: string;
  name: string;
  price: number;
  type: AssetType;
  logoUrl?: string;
  lastUpdated?: string;
  sourceUrl?: string;
  priceHistory?: number[];
}

export interface SearchResponse {
  bestMatch: SearchResult | null;
  suggestions: SearchResult[];
}

export interface GoldPrices {
  k24: number;
  k21: number;
  k18: number;
  change: number;
  lastUpdate: string;
}

// Custom error for UI handling
export class QuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuotaError";
  }
}

async function fetchWithRetry<T>(fn: () => Promise<T>, retries = 2, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const errorMsg = error?.message || error?.status || "";
    const isQuota = errorMsg.includes("429") || errorMsg.includes("RESOURCE_EXHAUSTED");
    
    if (isQuota) {
      throw new QuotaError("لقد تجاوزت حصة الاستخدام المجانية. يرجى استخدام مفتاح API خاص بك.");
    }
    
    if (retries > 0 && (error.status === 'UNKNOWN' || error.code === 500 || errorMsg.includes("500"))) {
      await new Promise(resolve => setTimeout(resolve, delay));
      return fetchWithRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

export const getLiveMarketData = async (symbols: string[]): Promise<{updates: LivePriceUpdate[], sources: any[]}> => {
  return fetchWithRetry(async () => {
    const today = new Date().toLocaleDateString('en-CA');
    const prompt = `أنت خبير مالي متخصص في البورصة المصرية. استخرج حصرياً البيانات الحقيقية والنهائية لليوم ${today} من صفحة الأسهم المصرية في Investing.com (https://sa.investing.com/equities/egypt) للرموز التالية: ${symbols.join(', ')}.
    المطلوب لكل سهم:
    1. السعر الحالي الحقيقي.
    2. نسبة التغير الحقيقية.
    3. مصفوفة "priceHistory" مكونة من 6 نقاط سعرية تعكس بدقة تحرك السعر الحقيقي (Trend) خلال الساعة الماضية كما يظهر في الرسوم البيانية للموقع.
    أخرج النتيجة بصيغة JSON فقط: [{"symbol": "string", "price": number, "change": number, "sourceUrl": "string", "priceHistory": [number, number, number, number, number, number]}].`;

    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              symbol: { type: Type.STRING },
              price: { type: Type.NUMBER },
              change: { type: Type.NUMBER },
              sourceUrl: { type: Type.STRING },
              priceHistory: { type: Type.ARRAY, items: { type: Type.NUMBER } }
            },
            required: ["symbol", "price", "change", "priceHistory"]
          }
        }
      },
    });

    const text = response.text || "[]";
    const updates = JSON.parse(text);
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const timestamp = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    
    const formattedUpdates = (Array.isArray(updates) ? updates : []).map(u => ({
      ...u,
      lastUpdated: timestamp
    }));

    return { 
      updates: formattedUpdates, 
      sources: groundingChunks 
    };
  });
};

export const getAssetHistoryData = async (symbol: string, name: string): Promise<AssetHistoricalData> => {
  return fetchWithRetry(async () => {
    const prompt = `استخرج بيانات الأسعار التاريخية الحقيقية لسهم ${name} (${symbol}) من Investing.com للبورصة المصرية.
    المطلوب هو 3 مجموعات من البيانات:
    1. "1M": مصفوفة من 10 نقاط سعرية تغطي الشهر الماضي.
    2. "6M": مصفوفة من 10 نقاط سعرية تغطي الـ 6 أشهر الماضية.
    3. "1Y": مصفوفة من 10 نقاط سعرية تغطي السنة الماضية.
    يجب أن تعكس الأرقام الإغلاقات الحقيقية المسجلة في الموقع.
    أخرج JSON فقط بصيغة: {"1M": [number...], "6M": [number...], "1Y": [number...]}`;

    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            "1M": { type: Type.ARRAY, items: { type: Type.NUMBER } },
            "6M": { type: Type.ARRAY, items: { type: Type.NUMBER } },
            "1Y": { type: Type.ARRAY, items: { type: Type.NUMBER } }
          },
          required: ["1M", "6M", "1Y"]
        }
      }
    });

    return JSON.parse(response.text || '{"1M":[], "6M":[], "1Y":[]}');
  });
};

export const getDeepStockAnalysis = async (symbol: string, name: string): Promise<DetailedStockReport> => {
  return fetchWithRetry(async () => {
    const prompt = `أجرِ تحليلاً عميقاً وحقيقياً لسهم ${name} (${symbol}) في مصر لليوم.
    اعتمد كلياً على البيانات الحية والتقارير في https://sa.investing.com/equities/egypt.
    حلل:
    1. ملخص الـ 12 شهر الماضي.
    2. الأحداث الجوهرية الحقيقية المعلنة اليوم.
    3. 3 مؤشرات فنية حقيقية (RSI, MACD, Moving Averages).
    4. السعر المستهدف المستقبلي بناءً على تقديرات المحللين في الموقع.
    النتيجة JSON فقط.`;

    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symbol: { type: Type.STRING },
            name: { type: Type.STRING },
            history12Months: { type: Type.STRING },
            currentEvents: { type: Type.ARRAY, items: { type: Type.STRING } },
            technicalSignals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  indicator: { type: Type.STRING },
                  value: { type: Type.STRING },
                  interpretation: { type: Type.STRING }
                },
                required: ["indicator", "value", "interpretation"]
              }
            },
            futureExpectations: {
              type: Type.OBJECT,
              properties: {
                targetPrice: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                rationale: { type: Type.STRING }
              },
              required: ["targetPrice", "timeframe", "rationale"]
            }
          },
          required: ["symbol", "name", "history12Months", "currentEvents", "technicalSignals", "futureExpectations"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter(chunk => chunk.web)
      .map(chunk => ({ title: chunk.web.title, uri: chunk.web.uri }));

    return { ...data, sources };
  });
};

export const getGoldPricesEgypt = async (): Promise<GoldPrices | null> => {
  return fetchWithRetry(async () => {
    const prompt = `استخرج أسعار الذهب الحقيقية الحالية في مصر (عيار 24، 21، 18) لليوم من مصادر موثوقة مثل Investing.com أو iSagh. أخرج النتيجة بصيغة JSON فقط.`;

    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        tools: [{ googleSearch: {} }], 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            k24: { type: Type.NUMBER },
            k21: { type: Type.NUMBER },
            k18: { type: Type.NUMBER },
            change: { type: Type.NUMBER },
            lastUpdate: { type: Type.STRING }
          },
          required: ["k24", "k21", "k18", "change", "lastUpdate"]
        }
      }
    });
    return JSON.parse(response.text || "null");
  });
};

export const searchStockOnEGX = async (query: string): Promise<SearchResponse | null> => {
  return fetchWithRetry(async () => {
    const today = new Date().toLocaleDateString('en-CA');
    const prompt = `ابحث عن السهم ${query} في بورصة مصر لليوم ${today} مستخدماً حصراً بيانات https://sa.investing.com/equities/egypt.
    إذا وجدت تطابقاً دقيقاً ضعه في "bestMatch".
    إذا لم تجد تطابقاً دقيقاً أو كنت تريد اقتراح بدائل مشابهة، ضع حتى 4 نتائج في مصفوفة "suggestions".
    أخرج JSON يتضمن:
    1. الرمز والاسم.
    2. السعر اللحظي الحقيقي.
    3. رابط شعار الشركة الرسمي.
    4. الرابط المباشر لصفحة السهم.
    5. مصفوفة "priceHistory" من 6 نقاط.
    أخرج JSON فقط.`;

    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        tools: [{ googleSearch: {} }], 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            bestMatch: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                symbol: { type: Type.STRING },
                name: { type: Type.STRING },
                price: { type: Type.NUMBER },
                type: { type: Type.STRING },
                logoUrl: { type: Type.STRING },
                sourceUrl: { type: Type.STRING },
                priceHistory: { type: Type.ARRAY, items: { type: Type.NUMBER } }
              },
              required: ["symbol", "name", "price", "type", "priceHistory"]
            },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  symbol: { type: Type.STRING },
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  type: { type: Type.STRING },
                  logoUrl: { type: Type.STRING },
                  sourceUrl: { type: Type.STRING },
                  priceHistory: { type: Type.ARRAY, items: { type: Type.NUMBER } }
                },
                required: ["symbol", "name", "price", "type", "priceHistory"]
              }
            }
          },
          required: ["suggestions"]
        }
      }
    });
    
    const result: SearchResponse = JSON.parse(response.text || "null");
    if (result) {
      const timestamp = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      if (result.bestMatch) result.bestMatch.lastUpdated = timestamp;
      result.suggestions = result.suggestions.map(s => ({ ...s, lastUpdated: timestamp }));
    }
    return result;
  });
};

export const getMarketAnalysis = async (): Promise<{insights: MarketInsight[], sources: any[]}> => {
  return fetchWithRetry(async () => {
    const prompt = `قم بتحليل حقيقي وفوري لأداء البورصة المصرية اليوم بناءً على بيانات https://sa.investing.com/equities/egypt. قدم 3 رؤى استثمارية حقيقية بناءً على حجم التداول والأسهم الأكثر ارتفاعاً/انخفاضاً. أخرج النتيجة كمصفوفة JSON فقط.`;
    const response = await getAI().models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        tools: [{ googleSearch: {} }], 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              content: { type: Type.STRING },
              sentiment: { type: Type.STRING },
              recommendation: { type: Type.STRING }
            },
            required: ["title", "content", "sentiment", "recommendation"]
          }
        }
      },
    });
    
    const text = response.text || "[]";
    const insights = JSON.parse(text);
    
    return {
      insights: Array.isArray(insights) ? insights : [],
      sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
    };
  });
};
