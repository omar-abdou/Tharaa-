
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  TrendingUp, 
  Briefcase, 
  LayoutDashboard, 
  Search, 
  Plus, 
  Globe, 
  RefreshCw,
  X,
  Info,
  Loader2,
  Edit2,
  Trash2,
  Coins,
  Star,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Menu,
  Activity,
  Save,
  Zap,
  Calendar,
  Newspaper,
  LineChart,
  Target,
  ExternalLink,
  Download,
  Upload,
  FileText,
  CheckCircle2,
  ArrowLeftRight,
  ShieldCheck,
  Link as LinkIcon,
  Clock,
  Moon,
  Sun,
  Key,
  AlertTriangle,
  PieChart as PieChartIcon,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  Sparkles,
  Lightbulb,
  BrainCircuit,
  CornerDownLeft,
  ChevronDown,
  ChevronUp,
  AreaChart as AreaChartIcon
} from 'lucide-react';
import { ResponsiveContainer, LineChart as RechartsLineChart, Line, YAxis, PieChart, Pie, Cell, Tooltip, AreaChart, Area, XAxis, CartesianGrid } from 'recharts';
import { Asset, AssetType, MarketInsight, DetailedStockReport, AssetHistoricalData } from './types';
import { getMarketAnalysis, getLiveMarketData, searchStockOnEGX, SearchResult, SearchResponse, getGoldPricesEgypt, GoldPrices, getDeepStockAnalysis, getAssetHistoryData, QuotaError } from './geminiService';

const STORAGE_KEY = 'tharaa_portfolio_assets';
const WATCHLIST_KEY = 'tharaa_watchlist_symbols';
const THEME_KEY = 'tharaa_app_theme';

const MiniSparkline: React.FC<{ data: number[]; isPositive: boolean }> = ({ data, isPositive }) => {
  const chartData = useMemo(() => data.map((val, i) => ({ value: val, id: i })), [data]);
  if (!data || data.length === 0) return <div className="h-full w-full bg-slate-100 dark:bg-slate-800 animate-pulse rounded-lg" />;
  
  return (
    <div className="h-10 w-24">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={chartData}>
          <YAxis domain={['auto', 'auto']} hide />
          <Line 
            type="monotone" 
            dataKey="value" 
            stroke={isPositive ? '#10b981' : '#ef4444'} 
            strokeWidth={2.5} 
            dot={false} 
            isAnimationActive={true}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

const HistoricalPriceChart: React.FC<{ 
  asset: Asset; 
  theme: 'light' | 'dark';
  onUpdate: (id: string, history: AssetHistoricalData) => void;
}> = ({ asset, theme, onUpdate }) => {
  const [timeframe, setTimeframe] = useState<keyof AssetHistoricalData>('1M');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!asset.historicalData) {
        setLoading(true);
        try {
          const data = await getAssetHistoryData(asset.symbol, asset.name);
          onUpdate(asset.id, data);
        } catch (e) {
          console.error("Failed to fetch history:", e);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchHistory();
  }, [asset.id]);

  const chartData = useMemo(() => {
    const points = asset.historicalData?.[timeframe] || [];
    return points.map((val, i) => ({ value: val, name: i }));
  }, [asset.historicalData, timeframe]);

  if (loading) {
    return (
      <div className="w-full h-48 flex flex-col items-center justify-center gap-3 animate-pulse">
        <Loader2 className="animate-spin text-emerald-500" />
        <p className="text-[10px] font-black text-slate-400">جاري جلب البيانات التاريخية...</p>
      </div>
    );
  }

  if (!asset.historicalData) return null;

  return (
    <div className="w-full mt-6 animate-in slide-in-from-top-2 duration-300">
      <div className="flex justify-between items-center mb-6">
        <div className="flex gap-2">
          {(['1M', '6M', '1Y'] as const).map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-4 py-1.5 rounded-xl text-[10px] font-black transition-all ${
                timeframe === tf
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-100 dark:shadow-none'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200'
              }`}
            >
              {tf === '1M' ? 'شهر' : tf === '6M' ? '6 أشهر' : 'سنة'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-slate-400">
           <LineChart size={14} />
           <span className="text-[10px] font-bold uppercase tracking-widest">تطور السعر</span>
        </div>
      </div>
      
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id={`colorPrice-${asset.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Tooltip 
              contentStyle={{ 
                backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                border: 'none',
                borderRadius: '1rem',
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                fontWeight: 'bold',
                fontSize: '12px',
                textAlign: 'right'
              }}
              formatter={(value: number) => [`${value.toLocaleString()} ج.م`, 'السعر']}
              labelStyle={{ display: 'none' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke="#10b981" 
              strokeWidth={3}
              fillOpacity={1} 
              fill={`url(#colorPrice-${asset.id})`}
              isAnimationActive={true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const AssetIcon: React.FC<{ asset: Partial<Asset | SearchResult>; size?: 'sm' | 'md' | 'lg' }> = ({ asset, size = 'md' }) => {
  const [error, setError] = useState(false);
  const sizeClasses = { sm: 'w-8 h-8 text-xs', md: 'w-12 h-12 text-sm', lg: 'w-14 h-14 text-lg' };
  if (asset.logoUrl && !error) {
    return (
      <div className={`${sizeClasses[size]} rounded-xl overflow-hidden bg-white dark:bg-slate-700 shadow-sm border border-slate-100 dark:border-slate-600 flex items-center justify-center`}>
        <img src={asset.logoUrl} alt={asset.symbol} className="w-full h-full object-contain p-1" onError={() => setError(true)} />
      </div>
    );
  }
  return (
    <div className={`${sizeClasses[size]} rounded-xl flex items-center justify-center font-bold shadow-sm bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 uppercase`}>
      {asset.symbol?.substring(0, 2) || '??'}
    </div>
  );
};

const DeepAnalysisModal: React.FC<{
  report: DetailedStockReport | null;
  loading: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
}> = ({ report, loading, onClose, theme }) => {
  if (!loading && !report) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md text-right" dir="rtl">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 border border-white/10">
        <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-600 text-white rounded-2xl shadow-lg shadow-emerald-100 dark:shadow-none"><Zap size={24} /></div>
            <div>
              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100">التحليل الذكي (EGX Turbo)</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-bold">{loading ? 'جاري تحليل البيانات بسرعة فائقة...' : `${report?.name} (${report?.symbol})`}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all text-slate-400 border border-transparent hover:border-slate-200 dark:hover:border-slate-700"><X size={24} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-6">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-emerald-100 dark:border-emerald-900 border-t-emerald-600 rounded-full animate-spin" />
                <Zap className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-600 animate-pulse" size={32} />
              </div>
              <div className="text-center space-y-2">
                <p className="text-slate-600 dark:text-slate-300 font-black text-xl">تحليل ذكي فائق السرعة...</p>
                <p className="text-slate-400 text-sm font-bold">يتم الآن مسح تقارير الـ 12 شهراً الماضية والبيانات الفنية</p>
              </div>
            </div>
          ) : report && (
            <>
              <section className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-black"><Calendar size={20} /> <h3>تقرير الـ 12 شهراً الماضية</h3></div>
                <div className="bg-emerald-50/30 dark:bg-emerald-900/10 p-6 rounded-[2rem] border border-emerald-100/50 dark:border-emerald-800 leading-relaxed text-slate-700 dark:text-slate-300 font-medium">
                  {report.history12Months}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-black"><Newspaper size={20} /> <h3>الأحداث والأنباء الجارية</h3></div>
                <div className="grid gap-3">
                  {Array.isArray(report.currentEvents) && report.currentEvents.map((event, i) => (
                    <div key={i} className="flex gap-4 p-5 bg-white dark:bg-slate-800 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm hover:border-blue-200 dark:hover:border-blue-700 transition-colors">
                      <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 font-black">{i+1}</div>
                      <p className="text-slate-700 dark:text-slate-300 text-sm font-bold flex items-center">{event}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex items-center gap-2 text-purple-700 dark:text-purple-400 font-black"><LineChart size={20} /> <h3>المؤشرات الفنية</h3></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Array.isArray(report.technicalSignals) && report.technicalSignals.map((sig, i) => (
                    <div key={i} className="bg-slate-50 dark:bg-slate-800 p-6 rounded-[2rem] border border-slate-200 dark:border-slate-700 text-center group hover:bg-white dark:hover:bg-slate-750 hover:shadow-lg transition-all">
                      <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">{sig.indicator}</p>
                      <p className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">{sig.value}</p>
                      <div className={`px-4 py-1.5 rounded-xl text-[10px] font-black inline-block ${sig.interpretation?.includes('شراء') ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : sig.interpretation?.includes('بيع') ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'}`}>{sig.interpretation}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-slate-900 dark:bg-black text-white p-10 rounded-[3rem] relative overflow-hidden shadow-2xl border border-white/5">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full translate-x-1/2 -translate-y-1/2 blur-3xl" />
                <div className="relative z-10 grid md:grid-cols-2 gap-10 items-center">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 font-black text-emerald-400"><Target size={28} /> <h3 className="text-xl">المستهدف السعري</h3></div>
                    <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10">
                       <p className="text-4xl font-black text-white mb-2">{report.futureExpectations?.targetPrice} <span className="text-sm font-bold text-emerald-400">ج.م</span></p>
                       <p className="text-emerald-300 font-bold italic tracking-wide">{report.futureExpectations?.timeframe}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <p className="text-slate-400 text-xs font-black uppercase tracking-widest">التحليل التوقعي</p>
                    <p className="text-slate-200 text-sm leading-relaxed italic font-medium">"{report.futureExpectations?.rationale}"</p>
                  </div>
                </div>
              </section>

              {Array.isArray(report.sources) && report.sources.length > 0 && (
                <section className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-4">
                  <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-tighter">مصادر التحليل الموثوقة:</p>
                  <div className="flex flex-wrap gap-2">
                    {report.sources.map((s, i) => (
                      <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-700 dark:hover:text-emerald-400 text-slate-600 dark:text-slate-400 text-[10px] font-black rounded-xl transition-all border border-slate-200 dark:border-slate-700">
                        <ExternalLink size={14} /> {s.title}
                      </a>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'portfolio' | 'insights'>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return (saved as 'light' | 'dark') || 'light';
  });

  const [assets, setAssets] = useState<Asset[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  
  const [watchlist, setWatchlist] = useState<SearchResult[]>(() => {
    const saved = localStorage.getItem(WATCHLIST_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const [insights, setInsights] = useState<MarketInsight[]>([]);
  const [insightSources, setInsightSources] = useState<any[]>([]);
  const [refreshingPrices, setRefreshingPrices] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [prefilledAsset, setPrefilledAsset] = useState<Partial<Asset> | null>(null);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [expandedAssetCharts, setExpandedAssetCharts] = useState<Record<string, boolean>>({});
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null);

  const [goldPrices, setGoldPrices] = useState<GoldPrices | null>(null);
  const [deepReport, setDeepReport] = useState<DetailedStockReport | null>(null);
  const [loadingDeep, setLoadingDeep] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);
  
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);
  const [hasCustomKey, setHasCustomKey] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSuccessToast, setShowSuccessToast] = useState<{show: boolean, msg: string}>({show: false, msg: ''});

  useEffect(() => { 
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets)); 
  }, [assets]);
  
  useEffect(() => { 
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist)); 
  }, [watchlist]);
  
  useEffect(() => { 
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const has = await window.aistudio.hasSelectedApiKey();
        setHasCustomKey(has);
      }
    };
    checkKey();
    fetchInsights(); 
    fetchGold(); 
    refreshPrices(); 
  }, []);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const triggerToast = (msg: string) => {
    setShowSuccessToast({show: true, msg});
    setTimeout(() => setShowSuccessToast({show: false, msg: ''}), 3000);
  };

  const handleError = (err: any) => {
    if (err instanceof QuotaError || err?.message?.includes("429")) {
      setIsQuotaExceeded(true);
    } else {
      console.error(err);
      alert("حدث خطأ غير متوقع. يرجى المحاولة لاحقاً.");
    }
  };

  const fetchInsights = async () => {
    setLoadingInsights(true);
    try {
      const { insights, sources } = await getMarketAnalysis();
      setInsights(Array.isArray(insights) ? insights : []);
      setInsightSources(Array.isArray(sources) ? sources : []);
    } catch (err) { handleError(err); }
    finally { setLoadingInsights(false); }
  };

  const fetchGold = async () => {
    try {
      const data = await getGoldPricesEgypt();
      if (data) setGoldPrices(data);
    } catch (err) { handleError(err); }
  };

  const refreshPrices = async () => {
    setRefreshingPrices(true);
    const allSymbols = Array.from(new Set([
      ...assets.filter(a => a.type === AssetType.STOCK).map(a => a.symbol),
      ...watchlist.map(w => w.symbol)
    ]));

    if (allSymbols.length > 0) {
      try {
        const { updates } = await getLiveMarketData(allSymbols);
        if (updates && Array.isArray(updates) && updates.length > 0) {
          setAssets(prev => prev.map(asset => {
            const update = updates.find(u => u.symbol.toUpperCase() === asset.symbol.toUpperCase());
            return update ? { 
              ...asset, 
              currentPrice: update.price, 
              change: update.change,
              lastUpdated: update.lastUpdated,
              sourceUrl: update.sourceUrl,
              priceHistory: update.priceHistory
            } : asset;
          }));
          setWatchlist(prev => prev.map(item => {
            const update = updates.find(u => u.symbol.toUpperCase() === item.symbol.toUpperCase());
            return update ? { 
              ...item, 
              price: update.price, 
              change: update.change,
              lastUpdated: update.lastUpdated,
              sourceUrl: update.sourceUrl,
              priceHistory: update.priceHistory
            } : item;
          }));
          setIsQuotaExceeded(false);
        }
      } catch (err) { handleError(err); }
    }
    setRefreshingPrices(false);
  };

  const handleApiKeySelection = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasCustomKey(true);
      setIsQuotaExceeded(false);
      refreshPrices(); // Retry with new key
    }
  };

  const exportData = () => {
    const data = {
      assets,
      watchlist,
      exportedAt: new Date().toISOString(),
      app: "Tharaa - ثراء"
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tharaa_backup_${new Date().toLocaleDateString('ar-EG').replace(/\//g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast("تم تصدير البيانات بنجاح!");
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        if (data.assets && Array.isArray(data.assets) && data.watchlist && Array.isArray(data.watchlist)) {
          if (window.confirm(`تم العثور على (${data.assets.length}) أصول و (${data.watchlist.length}) عناصر مراقبة. هل تريد استبدال بياناتك الحالية؟`)) {
            setAssets(data.assets);
            setWatchlist(data.watchlist);
            triggerToast("تم استيراد البيانات وتحديثها!");
            refreshPrices();
          }
        } else {
          alert("تنسيق الملف غير مدعوم. تأكد من أن الملف نصي تم تصديره من 'ثراء'.");
        }
      } catch (err) {
        alert("فشل قراءة الملف. الملف قد يكون تالفاً.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeepAnalysis = async (item: SearchResult) => {
    setLoadingDeep(true);
    setDeepReport(null);
    try {
      const report = await getDeepStockAnalysis(item.symbol, item.name);
      setDeepReport(report);
    } catch (e) {
      handleError(e);
    } finally {
      setLoadingDeep(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResponse(null);
    try {
      const result = await searchStockOnEGX(searchQuery);
      setSearchResponse(result);
      setIsQuotaExceeded(false);
    } catch (err) {
      handleError(err);
    } finally {
      setIsSearching(false);
    }
  };

  const addToWatchlist = (item: SearchResult) => {
    if (!watchlist.some(w => w.symbol === item.symbol)) {
      setWatchlist(prev => [...prev, item]);
      triggerToast("تمت الإضافة للمراقبة");
    }
  };

  const moveWatchlistToPortfolio = (item: SearchResult) => {
    setPrefilledAsset({
      symbol: item.symbol,
      name: item.name,
      type: item.type,
      logoUrl: item.logoUrl,
      priceHistory: item.priceHistory
    });
    setEditingAsset(null);
    setIsFormModalOpen(true);
  };

  const removeFromWatchlist = (symbol: string) => {
    setWatchlist(prev => prev.filter(w => w.symbol !== symbol));
  };

  const toggleChart = (id: string) => {
    setExpandedAssetCharts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const updateAssetHistoricalData = (id: string, history: AssetHistoricalData) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, historicalData: history } : a));
  };

  const stats = useMemo(() => {
    const totalValue = assets.reduce((acc, curr) => acc + (curr.currentPrice * curr.quantity), 0);
    const totalCost = assets.reduce((acc, curr) => acc + (curr.avgPurchasePrice * curr.quantity), 0);
    const totalGain = totalValue - totalCost;
    const gainPercentage = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;

    const allocationMap = assets.reduce((acc, curr) => {
      const val = curr.currentPrice * curr.quantity;
      acc[curr.type] = (acc[curr.type] || 0) + val;
      return acc;
    }, {} as Record<string, number>);

    const allocationData = Object.entries(allocationMap).map(([name, value]) => ({ name, value }));

    return { totalValue, totalCost, totalGain, gainPercentage, allocationData };
  }, [assets]);

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];

  return (
    <div className={`min-h-screen flex transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'} overflow-x-hidden text-right`} dir="rtl">
      {isSidebarOpen && <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />}

      <aside className={`fixed lg:static inset-y-0 right-0 z-50 w-72 transition-all duration-300 border-l ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} transform ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'} lg:translate-x-0 shadow-2xl lg:shadow-none`}>
        <div className="p-8 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-12">
            <div className="p-2.5 bg-emerald-600 rounded-2xl text-white shadow-xl shadow-emerald-100 dark:shadow-none"><TrendingUp size={28} /></div>
            <h1 className={`text-3xl font-black tracking-tighter ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-800'}`}>ثراء</h1>
          </div>
          
          <nav className="space-y-2 flex-1">
            {[ 
              { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard }, 
              { id: 'portfolio', label: 'المحفظة', icon: Briefcase }, 
              { id: 'insights', label: 'الذكاء المالي', icon: Globe } 
            ].map(item => (
              <button key={item.id} onClick={() => { setActiveTab(item.id as any); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-4 px-5 py-4 rounded-[1.5rem] transition-all ${activeTab === item.id ? 'bg-emerald-600 text-white font-bold shadow-2xl shadow-emerald-100 dark:shadow-none' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                <item.icon size={22} /> <span className="text-sm font-black">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className={`mt-auto p-6 rounded-[2.5rem] border space-y-4 ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
             <div className="flex items-center gap-2 mb-2 text-slate-400 dark:text-slate-500">
                <ShieldCheck size={14} />
                <p className="text-[10px] font-black uppercase tracking-widest">مركز البيانات والنسخ</p>
             </div>
             
             <button onClick={handleApiKeySelection} className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-[10px] font-black transition-all border ${hasCustomKey ? 'bg-emerald-600/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400' : 'bg-blue-600/10 border-blue-500/30 text-blue-600 dark:text-blue-400'}`}>
                <Key size={14} /> {hasCustomKey ? 'مفتاح API نشط' : 'ترقية الوصول (API)'}
             </button>

             <button onClick={exportData} className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl text-xs font-black transition-all border ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600' : 'bg-white border-slate-200 text-slate-700 hover:shadow-lg'}`}>
                <Download size={18} className="text-emerald-600 dark:text-emerald-400" /> تصدير الملف
             </button>
             <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 dark:bg-emerald-600 text-white rounded-2xl text-xs font-black hover:opacity-90 transition-all shadow-xl">
                <Upload size={18} /> تحميل خارجي
             </button>
             <input type="file" ref={fileInputRef} onChange={importData} accept=".txt" className="hidden" />
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        {isQuotaExceeded && (
          <div className="bg-amber-500 dark:bg-amber-600 text-white px-8 py-4 flex items-center justify-between gap-4 animate-in slide-in-from-top duration-300 sticky top-0 z-[100] shadow-lg">
             <div className="flex items-center gap-4">
                <AlertTriangle size={24} className="animate-pulse" />
                <p className="text-sm font-black">لقد تجاوزت الحصة المجانية! لضمان استمرار التحديث اللحظي، يرجى استخدام مفتاح API الخاص بك.</p>
             </div>
             <button onClick={handleApiKeySelection} className="bg-white text-amber-600 px-6 py-2 rounded-xl text-xs font-black hover:bg-amber-50 transition-all flex items-center gap-2">
                <Key size={14} /> تفعيل المفتاح الآن
             </button>
          </div>
        )}

        {showSuccessToast.show && (
          <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-top duration-300">
            <div className="bg-emerald-600 text-white px-10 py-5 rounded-[2.5rem] shadow-2xl flex items-center gap-4 font-black text-lg">
              <CheckCircle2 size={24} /> {showSuccessToast.msg}
            </div>
          </div>
        )}

        <header className={`sticky top-0 z-30 transition-colors duration-300 border-b px-8 py-5 flex justify-between items-center backdrop-blur-md ${theme === 'dark' ? 'bg-slate-950/80 border-slate-800' : 'bg-white/80 border-slate-200'}`}>
          <button className="p-2 lg:hidden text-slate-600 dark:text-slate-400" onClick={() => setIsSidebarOpen(true)}><Menu size={24} /></button>
          
          <div className="hidden md:flex items-center gap-3 text-slate-500 dark:text-slate-400 text-xs bg-slate-100 dark:bg-slate-900 px-5 py-2.5 rounded-[1.5rem] border border-slate-200 dark:border-slate-800">
             <Globe size={16} className="text-emerald-500" /> <span className="font-black">البورصة المصرية • مزامنة لحظية 2025</span>
          </div>

          <div className="flex items-center gap-3">
            {refreshingPrices && <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-2 rounded-full border border-emerald-100 dark:border-emerald-800"><RefreshCw size={12} className="animate-spin" /> جاري التحديث...</div>}
            
            <button onClick={toggleTheme} className={`p-3 rounded-2xl transition-all border shadow-sm ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-amber-400' : 'bg-white border-slate-200 text-slate-600'}`}>
              {theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}
            </button>

            <button onClick={refreshPrices} disabled={refreshingPrices} className={`p-3 rounded-2xl transition-all border shadow-sm ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-white border-slate-200 text-slate-600'}`}>
              <RefreshCw size={22} className={refreshingPrices ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        <div className="p-6 lg:p-12 max-w-7xl mx-auto space-y-12">
          {activeTab === 'dashboard' && (
            <div className="space-y-12 animate-in fade-in slide-in-from-top-4 duration-700">
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className={`col-span-1 lg:col-span-2 p-10 rounded-[4rem] border relative overflow-hidden group shadow-xl ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                  <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-10">
                      <div>
                        <p className="text-slate-400 dark:text-slate-500 text-xs font-black uppercase mb-2 tracking-widest">مركز أداء المحفظة</p>
                        <h2 className="text-4xl font-black">{stats.totalValue.toLocaleString()} <span className="text-sm font-bold opacity-40">ج.م</span></h2>
                      </div>
                      <div className={`px-6 py-3 rounded-2xl flex items-center gap-3 font-black shadow-lg ${stats.totalGain >= 0 ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                        {stats.totalGain >= 0 ? <ArrowUpCircle size={20} /> : <ArrowDownCircle size={20} />}
                        <span>{stats.gainPercentage.toFixed(2)}%</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-auto">
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">التكلفة الإجمالية</p>
                        <p className="text-xl font-black">{stats.totalCost.toLocaleString()}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">صافي الربح/الخسارة</p>
                        <p className={`text-xl font-black ${stats.totalGain >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                          {stats.totalGain >= 0 ? '+' : ''}{stats.totalGain.toLocaleString()}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">الأصول النشطة</p>
                        <p className="text-xl font-black">{assets.length}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">تاريخ التحديث</p>
                        <p className="text-sm font-black text-slate-600 dark:text-slate-300 flex items-center gap-2">
                          <Clock size={14} className="text-emerald-500" /> اليوم
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`p-10 rounded-[4rem] border relative overflow-hidden shadow-xl ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                   <p className="text-slate-400 dark:text-slate-500 text-xs font-black uppercase mb-6 tracking-widest text-center">توزيع المحفظة</p>
                   {assets.length > 0 ? (
                     <div className="h-48 w-full relative">
                       <ResponsiveContainer width="100%" height="100%">
                         <PieChart>
                           <Pie
                             data={stats.allocationData}
                             cx="50%"
                             cy="50%"
                             innerRadius={60}
                             outerRadius={80}
                             paddingAngle={5}
                             dataKey="value"
                           >
                             {stats.allocationData.map((entry, index) => (
                               <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                             ))}
                           </Pie>
                           <Tooltip 
                            contentStyle={{ borderRadius: '1rem', border: 'none', fontWeight: 'bold' }}
                            formatter={(value: number) => [`${value.toLocaleString()} ج.م`, 'القيمة']}
                           />
                         </PieChart>
                       </ResponsiveContainer>
                       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                         <PieChartIcon className="text-slate-300 dark:text-slate-700 mx-auto" size={24} />
                       </div>
                     </div>
                   ) : (
                    <div className="h-48 flex items-center justify-center">
                       <p className="text-slate-400 text-xs font-bold italic">أضف أصولاً لعرض التوزيع</p>
                    </div>
                   )}
                   <div className="mt-4 flex flex-wrap justify-center gap-4">
                      {stats.allocationData.map((item, idx) => (
                        <div key={item.name} className="flex items-center gap-2">
                           <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                           <span className="text-[10px] font-black text-slate-500 uppercase">{item.name}</span>
                        </div>
                      ))}
                   </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 p-10 rounded-[4rem] text-white shadow-2xl shadow-amber-100 dark:shadow-none flex flex-col lg:flex-row justify-between items-center gap-10 relative overflow-hidden border-4 border-white/20">
                <div className="flex items-center gap-8 relative z-10">
                  <div className="p-6 bg-white/20 rounded-[2.5rem] backdrop-blur-xl border border-white/20 shadow-inner"><Coins size={48} /></div>
                  <div className="text-right">
                    <h3 className="text-3xl font-black mb-1">الذهب في مصر</h3>
                    <p className="text-amber-100 text-sm font-bold opacity-80 flex items-center gap-2"><Activity size={14} /> تحديث لحظي • {goldPrices?.lastUpdate || '---'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-6 lg:gap-14 text-center flex-1 max-w-3xl relative z-10 w-full">
                  <div className="bg-black/5 p-6 rounded-[2.5rem] border border-white/10"><p className="text-[10px] text-amber-100 font-black mb-2 uppercase tracking-widest">عيار 24</p><p className="text-2xl font-black">{goldPrices?.k24.toLocaleString() || '---'}</p></div>
                  <div className="bg-white/20 p-6 rounded-[2.5rem] border border-white/30 ring-8 ring-white/10 shadow-2xl"><p className="text-[10px] text-white font-black mb-2 uppercase tracking-widest">عيار 21</p><p className="text-3xl font-black">{goldPrices?.k21.toLocaleString() || '---'}</p></div>
                  <div className="bg-black/5 p-6 rounded-[2.5rem] border border-white/10"><p className="text-[10px] text-amber-100 font-black mb-2 uppercase tracking-widest">عيار 18</p><p className="text-2xl font-black">{goldPrices?.k18.toLocaleString() || '---'}</p></div>
                </div>
              </div>

              <div className="space-y-8">
                <div className="flex justify-between items-center px-4">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-900 dark:bg-emerald-600 rounded-2xl text-white shadow-lg"><Eye size={24} /></div>
                    <h2 className="text-3xl font-black">قائمة المراقبة والتحويل اللحظي</h2>
                  </div>
                </div>

                <div className={`p-3 rounded-[3.5rem] border shadow-xl relative transition-colors ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                   <div className="p-8 border-b border-slate-50 dark:border-slate-800">
                      <form onSubmit={handleSearch} className="flex gap-4">
                        <div className="flex-1 relative">
                          <input type="text" placeholder="ابحث عن أي سهم مصري للبدء في تحليله ومراقبته..." className={`w-full border rounded-[2rem] py-5 px-14 outline-none text-sm font-black transition-all ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                          <Search className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
                        </div>
                        <button type="submit" disabled={isSearching} className={`px-10 rounded-[2.2rem] font-black text-sm transition-all shadow-xl active:scale-95 ${theme === 'dark' ? 'bg-emerald-600 text-white hover:bg-emerald-500' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                          {isSearching ? <Loader2 className="animate-spin" /> : 'بحث ذكي'}
                        </button>
                      </form>
                      
                      {searchResponse?.bestMatch && (
                        <div className={`mt-8 p-8 border rounded-[3rem] flex items-center justify-between animate-in zoom-in-95 duration-300 ${theme === 'dark' ? 'bg-emerald-900/10 border-emerald-800' : 'bg-emerald-50/50 border-emerald-100'}`}>
                          <div className="flex items-center gap-8 text-right">
                            <AssetIcon asset={searchResponse.bestMatch} size="lg" />
                            <div>
                                <h4 className="font-black text-xl mb-1">{searchResponse.bestMatch.name}</h4>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-black uppercase tracking-widest">{searchResponse.bestMatch.symbol} • EGX</span>
                                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-emerald-200" />
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-black">لحظي: {searchResponse.bestMatch.lastUpdated || 'الآن'}</span>
                                </div>
                            </div>
                          </div>
                          <div className="flex gap-4">
                             {searchResponse.bestMatch.sourceUrl && (
                               <a href={searchResponse.bestMatch.sourceUrl} target="_blank" rel="noopener noreferrer" className={`px-8 py-4 rounded-2xl text-xs font-black shadow-sm flex items-center gap-3 transition-all ${theme === 'dark' ? 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}`}>
                                 <ExternalLink size={18} /> Investing
                               </a>
                             )}
                             <button onClick={() => handleDeepAnalysis(searchResponse!.bestMatch!)} className={`px-8 py-4 rounded-2xl text-xs font-black shadow-sm flex items-center gap-3 transition-all ${theme === 'dark' ? 'bg-slate-800 text-emerald-400 border border-slate-700 hover:bg-slate-700' : 'bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-600 hover:text-white'}`}>
                                <Zap size={18} /> تحليل فوري
                             </button>
                             <button onClick={() => addToWatchlist(searchResponse!.bestMatch!)} className="bg-emerald-600 text-white px-10 py-4 rounded-2xl text-xs font-black shadow-xl shadow-emerald-100 dark:shadow-none flex items-center gap-3 hover:bg-emerald-700 transition-all">
                                <Star size={18} /> إضافة للمراقبة
                             </button>
                          </div>
                        </div>
                      )}

                      {searchResponse?.suggestions && searchResponse.suggestions.length > 0 && (
                        <div className="mt-8 space-y-4">
                           <div className="flex items-center gap-3 text-slate-400 dark:text-slate-500 mr-4">
                              <CornerDownLeft size={16} />
                              <p className="text-[10px] font-black uppercase tracking-widest">نتائج مشابهة قد تهمك:</p>
                           </div>
                           <div className="flex flex-wrap gap-4">
                              {searchResponse.suggestions.map((suggestion, idx) => (
                                <div key={idx} className={`p-4 rounded-3xl border flex items-center gap-6 transition-all hover:shadow-md animate-in slide-in-from-bottom-2 duration-300 ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700 hover:border-emerald-500/50' : 'bg-slate-50 border-slate-100 hover:bg-white hover:border-emerald-200'}`}>
                                   <AssetIcon asset={suggestion} size="sm" />
                                   <div className="min-w-[120px]">
                                      <h5 className="font-black text-xs line-clamp-1">{suggestion.name}</h5>
                                      <p className="text-[9px] text-slate-400 font-bold uppercase">{suggestion.symbol}</p>
                                   </div>
                                   <div className="flex gap-2">
                                      <button onClick={() => handleDeepAnalysis(suggestion)} className="p-2.5 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors" title="تحليل سريع">
                                         <Zap size={16} />
                                      </button>
                                      <button onClick={() => addToWatchlist(suggestion)} className="p-2.5 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors" title="إضافة للمراقبة">
                                         <Star size={16} />
                                      </button>
                                   </div>
                                </div>
                              ))}
                           </div>
                        </div>
                      )}
                   </div>

                   <div className="p-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
                      {watchlist.length > 0 ? (
                        watchlist.map((item) => (
                          <div key={item.symbol} className={`p-10 rounded-[3.5rem] border hover:shadow-2xl transition-all relative group overflow-hidden flex flex-col items-center ${theme === 'dark' ? 'bg-slate-800 border-slate-700 hover:border-emerald-600' : 'bg-slate-50/50 border-slate-100 hover:border-emerald-400 hover:bg-white'}`}>
                            <button onClick={() => removeFromWatchlist(item.symbol)} className="absolute top-6 left-6 p-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><X size={22} /></button>
                            <div className="absolute top-6 right-6">
                              <div className="flex items-center gap-2 px-3 py-1 bg-emerald-100/50 dark:bg-emerald-900/30 rounded-full border border-emerald-100 dark:border-emerald-800">
                                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                <span className="text-[9px] font-black text-emerald-700 dark:text-emerald-400 uppercase">Live</span>
                              </div>
                            </div>
                            <AssetIcon asset={item} size="lg" />
                            <div className="text-center mt-6 mb-8 w-full flex flex-col items-center">
                              <h4 className="font-black text-base mb-2 line-clamp-1">{item.name}</h4>
                              <div className="flex items-center justify-center gap-2 mb-4">
                                <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest">{item.symbol}</span>
                                {item.sourceUrl && (
                                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 text-slate-400 hover:text-emerald-600 bg-slate-100 dark:bg-slate-700 rounded-full transition-colors" title="التحقق من المصدر">
                                    <LinkIcon size={12} />
                                  </a>
                                )}
                              </div>
                              {item.priceHistory && (
                                <div className="flex justify-center w-full mb-2">
                                  <MiniSparkline data={item.priceHistory} isPositive={(item.change || 0) >= 0} />
                                </div>
                              )}
                            </div>
                            <div className="w-full grid grid-cols-2 gap-5 mb-8">
                               <div className={`p-5 rounded-[2rem] border text-center shadow-sm ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100'}`}>
                                  <p className="text-[10px] font-black text-slate-400 uppercase mb-1">السعر</p>
                                  <p className="text-xl font-black">{item.price.toLocaleString()}</p>
                                  <p className="text-[9px] text-slate-400 font-bold mt-1 flex items-center justify-center gap-1"><Clock size={10} /> {item.lastUpdated || 'جاري...'}</p>
                               </div>
                               <div className={`p-5 rounded-[2rem] border text-center flex flex-col items-center justify-center shadow-sm ${theme === 'dark' ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100'} ${(item.change || 0) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                  {(item.change || 0) >= 0 ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}
                                  <p className="text-lg font-black">{Math.abs(item.change || 0).toFixed(2)}%</p>
                               </div>
                            </div>
                            <div className="w-full space-y-3">
                              <button 
                                onClick={() => handleDeepAnalysis(item)}
                                className={`w-full py-5 font-black text-xs rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 ${theme === 'dark' ? 'bg-slate-950 text-emerald-400 hover:bg-slate-900' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
                              >
                                <Zap size={16} className="text-amber-400 fill-amber-400" /> تحليل EGX Turbo
                              </button>
                              <button 
                                onClick={() => moveWatchlistToPortfolio(item)}
                                className={`w-full py-5 font-black text-xs rounded-2xl border transition-all flex items-center justify-center gap-3 ${theme === 'dark' ? 'bg-emerald-600/10 text-emerald-400 border-emerald-900/30 hover:bg-emerald-600 hover:text-white' : 'bg-emerald-600/10 text-emerald-700 border-emerald-100 hover:bg-emerald-600 hover:text-white'}`}
                              >
                                <ArrowLeftRight size={16} /> نقل إلى المحفظة
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="col-span-full py-32 text-center">
                           <FileText className="w-20 h-20 text-slate-100 dark:text-slate-800 mx-auto mb-6" />
                           <p className="text-slate-400 font-black text-lg">لا توجد أسهم مراقبة حالياً.</p>
                           <p className="text-slate-500 dark:text-slate-600 text-sm mt-2 font-bold">ابدأ بالبحث أو استيراد ملفك نصي من القائمة الجانبية.</p>
                        </div>
                      )}
                   </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'portfolio' && (
            <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-10">
               <div className="flex justify-between items-center px-4">
                  <h2 className="text-3xl font-black">إدارة الأصول اللحظية</h2>
                  <button onClick={() => { setEditingAsset(null); setPrefilledAsset(null); setIsFormModalOpen(true); }} className="bg-emerald-600 text-white px-10 py-5 rounded-[2rem] text-sm font-black flex items-center gap-3 shadow-2xl shadow-emerald-100 dark:shadow-none hover:bg-emerald-700 transition-all active:scale-95"><Plus size={22} /> إضافة أصل جديد</button>
              </div>
              <div className="grid gap-8">
                {assets.length > 0 ? (
                  assets.map((asset) => (
                    <div key={asset.id} className={`p-10 rounded-[3.5rem] border flex flex-col items-center justify-between gap-10 hover:shadow-2xl transition-all border-r-8 border-r-transparent hover:border-r-emerald-500 relative group ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                      <div className="flex flex-col md:flex-row items-center justify-between w-full gap-10">
                        <div className="flex items-center gap-8 w-full md:w-1/4 text-right">
                          <AssetIcon asset={asset} size="md" />
                          <div>
                            <h4 className="font-black group-hover:text-emerald-500 transition-colors text-2xl mb-1">{asset.name}</h4>
                            <div className="flex items-center gap-2">
                              <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest">{asset.symbol}</span>
                              {asset.sourceUrl && <a href={asset.sourceUrl} target="_blank" className="text-slate-300 dark:text-slate-600 hover:text-emerald-500"><LinkIcon size={14} /></a>}
                            </div>
                          </div>
                        </div>
                        <div className="hidden md:flex flex-1 justify-center px-10">
                          {asset.priceHistory && (
                            <div className="w-full max-w-[150px] opacity-80 group-hover:opacity-100 transition-opacity">
                              <MiniSparkline data={asset.priceHistory} isPositive={(asset.change || 0) >= 0} />
                            </div>
                          )}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 flex-1 w-full text-right border-t md:border-t-0 pt-10 md:pt-0 dark:border-slate-800">
                          <div><p className="text-slate-400 dark:text-slate-500 text-[10px] font-black uppercase mb-3 tracking-widest">الكمية</p><p className="font-black text-xl">{asset.quantity.toLocaleString()}</p></div>
                          <div><p className="text-slate-400 dark:text-slate-500 text-[10px] font-black uppercase mb-3 tracking-widest">متوسط السعر</p><p className="font-black text-xl">{asset.avgPurchasePrice.toLocaleString()}</p></div>
                          <div>
                            <p className="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase mb-3 tracking-widest flex items-center gap-2">السعر الآن <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-emerald-200" /></p>
                            <p className="font-black text-emerald-700 dark:text-emerald-400 text-xl">{asset.currentPrice.toLocaleString()}</p>
                            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold mt-1"><Clock size={10} className="inline ml-1" /> {asset.lastUpdated || 'قيد الانتظار'}</p>
                          </div>
                          <div className="hidden md:block"><p className="text-slate-400 dark:text-slate-500 text-[10px] font-black uppercase mb-3 tracking-widest">القيمة اللحظية</p><p className="font-black text-xl">{(asset.currentPrice * asset.quantity).toLocaleString()} <span className="text-xs opacity-40">ج.م</span></p></div>
                        </div>
                        <div className="flex gap-4">
                          <button 
                            onClick={() => toggleChart(asset.id)} 
                            className={`p-5 rounded-[2rem] transition-all border shadow-sm ${theme === 'dark' ? 'bg-slate-800 text-emerald-400 border-slate-700 hover:bg-slate-700' : 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100'}`}
                            title="عرض الرسم البياني التاريخي"
                          >
                            <AreaChartIcon size={22} />
                          </button>
                          <button onClick={() => { setEditingAsset(asset); setPrefilledAsset(null); setIsFormModalOpen(true); }} className={`p-5 rounded-[2rem] transition-all border shadow-sm ${theme === 'dark' ? 'bg-slate-800 text-blue-400 border-slate-700 hover:bg-slate-700' : 'bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100'}`}><Edit2 size={22} /></button>
                          <button onClick={() => { setAssetToDelete(asset); }} className={`p-5 rounded-[2rem] transition-all border shadow-sm ${theme === 'dark' ? 'bg-slate-800 text-red-400 border-slate-700 hover:bg-slate-700' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}><Trash2 size={22} /></button>
                        </div>
                      </div>

                      {expandedAssetCharts[asset.id] && (
                        <div className="w-full pt-8 border-t dark:border-slate-800 mt-4">
                           <HistoricalPriceChart 
                            asset={asset} 
                            theme={theme} 
                            onUpdate={updateAssetHistoricalData}
                           />
                        </div>
                      )}

                      <button 
                        onClick={() => toggleChart(asset.id)}
                        className="absolute -bottom-4 left-1/2 -translate-x-1/2 p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-full shadow-md text-slate-400 hover:text-emerald-500 transition-colors"
                      >
                        {expandedAssetCharts[asset.id] ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className={`py-52 rounded-[4.5rem] border shadow-sm text-center flex flex-col items-center gap-10 transition-colors ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                     <div className="p-10 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-200 dark:text-slate-700 shadow-inner"><Briefcase size={100} /></div>
                     <div className="space-y-3">
                        <h3 className="text-3xl font-black tracking-tighter">محفظتك بانتظار أول أصل</h3>
                        <p className="text-slate-400 dark:text-slate-500 max-w-sm mx-auto font-bold">ابدأ بإضافة استثماراتك لمتابعتها بالذكاء الاصطناعي والحصول على تحليلات لحظية.</p>
                     </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'insights' && (
            <div className="space-y-12 animate-in slide-in-from-left-4 duration-700">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-4">
                  <div className="flex items-center gap-6">
                    <div className="p-5 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-[2.5rem] shadow-xl shadow-indigo-200 dark:shadow-none animate-pulse">
                      <BrainCircuit size={40} />
                    </div>
                    <div>
                      <h2 className="text-4xl font-black">رادار الذكاء الاصطناعي</h2>
                      <p className="text-slate-400 dark:text-slate-500 text-base font-black italic tracking-tight">تحليل حي ومعالجة فورية لبيانات البورصة المصرية لتقديم أفضل الرؤى</p>
                    </div>
                  </div>
                  <button 
                    onClick={fetchInsights} 
                    disabled={loadingInsights}
                    className="flex items-center gap-3 px-8 py-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-black shadow-sm hover:shadow-md transition-all disabled:opacity-50"
                  >
                    <RefreshCw size={18} className={loadingInsights ? 'animate-spin' : ''} />
                    تحديث التحليل الذكي
                  </button>
               </div>

               {loadingInsights ? (
                 <div className="py-40 flex flex-col items-center justify-center gap-8">
                   <div className="relative">
                      <div className="w-24 h-24 border-8 border-slate-100 dark:border-slate-800 border-t-indigo-600 rounded-full animate-spin" />
                      <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500" size={32} />
                   </div>
                   <div className="text-center space-y-2">
                      <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100">جاري قراءة السوق...</h3>
                      <p className="text-slate-400 font-bold">يتم الآن تحليل حجم التداول والاتجاهات اللحظية من Investing.com</p>
                   </div>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    {Array.isArray(insights) && insights.length > 0 ? insights.map((insight, idx) => (
                      <div key={idx} className={`group p-10 rounded-[3.5rem] border relative overflow-hidden flex flex-col shadow-lg transition-all hover:shadow-2xl hover:-translate-y-1 ${theme === 'dark' ? 'bg-slate-900 border-slate-800 hover:border-indigo-500/50' : 'bg-white border-slate-100 hover:border-indigo-200'}`}>
                        <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl opacity-10 rounded-full -translate-y-1/2 translate-x-1/2 ${insight.sentiment === 'bullish' ? 'bg-emerald-500' : insight.sentiment === 'bearish' ? 'bg-red-500' : 'bg-amber-500'}`} />
                        
                        <div className="flex items-center justify-between mb-8 relative z-10">
                           <div className={`px-5 py-2 rounded-xl text-[10px] font-black border tracking-widest uppercase shadow-sm ${
                             insight.sentiment === 'bullish' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800' : 
                             insight.sentiment === 'bearish' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border-red-100 dark:border-red-800' : 
                             'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-800'
                           }`}>
                             {insight.sentiment === 'bullish' ? 'تفاؤل شرائي' : insight.sentiment === 'bearish' ? 'حذر بيعي' : 'حياد سوقي'}
                           </div>
                           <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-indigo-500">
                             <Lightbulb size={24} />
                           </div>
                        </div>

                        <h4 className="font-black text-2xl mb-6 leading-tight min-h-[4rem] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{insight.title}</h4>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mb-10 leading-relaxed font-bold flex-1">{insight.content}</p>
                        
                        <div className={`p-8 rounded-[2.5rem] border border-dashed flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/50 ${
                          insight.sentiment === 'bullish' ? 'border-emerald-200 dark:border-emerald-900/50' : 
                          insight.sentiment === 'bearish' ? 'border-red-200 dark:border-red-900/50' : 
                          'border-amber-200 dark:border-amber-900/50'
                        }`}>
                          <div className="space-y-1">
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">توصية ثراء</p>
                             <p className="font-black text-slate-800 dark:text-slate-100 text-base">{insight.recommendation}</p>
                          </div>
                          <div className={`p-3 rounded-full ${insight.sentiment === 'bullish' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'}`}>
                             <ArrowUpRight size={24} />
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="col-span-full py-40 text-center">
                         <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-8 text-slate-300">
                            <BrainCircuit size={40} />
                         </div>
                         <h3 className="text-2xl font-black text-slate-400">لا تتوفر رؤى ذكية حالياً</h3>
                         <p className="text-slate-500 font-bold mt-2">اضغط على زر التحديث في الأعلى لإجراء مسح جديد للسوق.</p>
                      </div>
                    )}
                 </div>
               )}

               {insightSources.length > 0 && !loadingInsights && (
                 <div className="pt-10 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">مصادر التحليل اللحظي:</p>
                    <div className="flex flex-wrap gap-3">
                       {insightSources.map((source, idx) => (
                         <a key={idx} href={source.web?.uri} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black text-slate-600 dark:text-slate-400 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center gap-2">
                            <ExternalLink size={14} /> {source.web?.title || 'رابط المصدر'}
                         </a>
                       ))}
                    </div>
                 </div>
               )}
            </div>
          )}
        </div>
      </main>

      <DeepAnalysisModal 
        loading={loadingDeep} 
        report={deepReport} 
        onClose={() => { setDeepReport(null); setLoadingDeep(false); }} 
        theme={theme}
      />

      {isFormModalOpen && (
        <AssetFormModal 
          onClose={() => { setIsFormModalOpen(false); setEditingAsset(null); setPrefilledAsset(null); }} 
          onSubmit={async (data) => {
            if (editingAsset) {
              setAssets(prev => prev.map(a => a.id === editingAsset.id ? { ...a, ...data } : a));
              triggerToast("تم تحديث البيانات بنجاح");
            } else {
              const tempId = Math.random().toString(36).substr(2, 9);
              setAssets(prev => [...prev, { ...data, id: tempId, currentPrice: data.avgPurchasePrice, change: 0 }]);
              triggerToast("تمت الإضافة للمحفظة بنجاح");
              refreshPrices();
            }
            setIsFormModalOpen(false);
            setEditingAsset(null);
            setPrefilledAsset(null);
          }} 
          initialData={editingAsset || prefilledAsset || {}} 
          isEditing={!!editingAsset} 
          theme={theme}
        />
      )}
      
      {assetToDelete && (
        <DeleteConfirmModal 
          assetName={assetToDelete.name} 
          onClose={() => setAssetToDelete(null)} 
          onConfirm={() => { 
            setAssets(prev => prev.filter(a => a.id !== assetToDelete!.id)); 
            setAssetToDelete(null); 
            triggerToast("تم حذف الأصل بنجاح");
          }} 
          theme={theme}
        />
      )}
    </div>
  );
};

const AssetFormModal: React.FC<{
  onClose: () => void;
  onSubmit: (asset: Omit<Asset, 'id' | 'currentPrice' | 'change'>) => void;
  initialData?: Partial<Asset>;
  isEditing?: boolean;
  theme: 'light' | 'dark';
}> = ({ onClose, onSubmit, initialData, isEditing, theme }) => {
  const [formData, setFormData] = useState({ 
    symbol: initialData?.symbol || '', 
    name: initialData?.name || '', 
    type: initialData?.type || AssetType.STOCK, 
    quantity: initialData?.quantity?.toString() || '', 
    avgPurchasePrice: initialData?.avgPurchasePrice?.toString() || '', 
    logoUrl: initialData?.logoUrl || '',
    priceHistory: initialData?.priceHistory || []
  });

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl animate-in fade-in duration-300 text-right" dir="rtl">
      <div className={`w-full max-w-2xl rounded-[4.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
        <div className={`p-12 border-b flex justify-between items-center ${theme === 'dark' ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50/50 border-slate-100'}`}>
          <h2 className="text-3xl font-black flex items-center gap-5">
            {isEditing ? <Edit2 className="text-blue-500" /> : <Plus className="text-emerald-500" />}
            {isEditing ? 'تعديل بيانات الأصل' : 'إضافة استثمار جديد'}
          </h2>
          <button onClick={onClose} className={`p-5 rounded-[2rem] transition-all border ${theme === 'dark' ? 'hover:bg-slate-700 border-transparent hover:border-slate-600' : 'hover:bg-white border-transparent hover:border-slate-200 shadow-sm'}`}><X size={32} /></button>
        </div>
        <form onSubmit={(e) => { 
          e.preventDefault(); 
          onSubmit({ 
            symbol: formData.symbol.toUpperCase(), 
            name: formData.name, 
            type: formData.type, 
            quantity: Number(formData.quantity), 
            avgPurchasePrice: Number(formData.avgPurchasePrice), 
            logoUrl: formData.logoUrl,
            priceHistory: formData.priceHistory
          }); 
        }} className="p-12 space-y-10">
          
          <div className="grid grid-cols-2 gap-10">
            <div className="space-y-4">
              <label className="text-xs font-black text-slate-400 uppercase mr-3 tracking-widest">الرمز (EGX Symbol)</label>
              <input required disabled={isEditing || !!initialData?.symbol} type="text" placeholder="مثال: COMI" className={`w-full rounded-[2rem] py-6 px-8 outline-none font-black uppercase text-xl transition-all disabled:opacity-40 ${theme === 'dark' ? 'bg-slate-800 border-slate-700 focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={formData.symbol} onChange={e => setFormData({...formData, symbol: e.target.value})} />
            </div>
            <div className="space-y-4">
              <label className="text-xs font-black text-slate-400 uppercase mr-3 tracking-widest">نوع الاستثمار</label>
              <select disabled={isEditing} className={`w-full rounded-[2rem] py-6 px-8 font-black text-xl outline-none transition-all ${theme === 'dark' ? 'bg-slate-800 border-slate-700 focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as AssetType})}>
                <option value={AssetType.STOCK}>سهم عادي</option>
                <option value={AssetType.FUND}>صندوق استثمار</option>
                <option value={AssetType.BOND}>سندات / صكوك</option>
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-xs font-black text-slate-400 uppercase mr-3 tracking-widest">الاسم الرسمي للمنشأة</label>
            <input required disabled={!!initialData?.name} type="text" placeholder="مثال: البنك التجاري الدولي" className={`w-full rounded-[2rem] py-6 px-8 font-black text-xl outline-none transition-all disabled:opacity-40 ${theme === 'dark' ? 'bg-slate-800 border-slate-700 focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>

          <div className="grid grid-cols-2 gap-10">
            <div className="space-y-4">
              <label className="text-xs font-black text-slate-400 uppercase mr-3 tracking-widest">الكمية المملوكة</label>
              <input required type="number" placeholder="0" className={`w-full rounded-[2rem] py-6 px-8 font-black text-xl outline-none transition-all ${theme === 'dark' ? 'bg-slate-800 border-slate-700 focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} />
            </div>
            <div className="space-y-4">
              <label className="text-xs font-black text-slate-400 uppercase mr-3 tracking-widest">سعر الشراء (للوحدة)</label>
              <input required type="number" step="0.0001" placeholder="0.00" className={`w-full rounded-[2rem] py-6 px-8 font-black text-xl outline-none transition-all ${theme === 'dark' ? 'bg-slate-800 border-slate-700 focus:ring-emerald-400/20' : 'bg-slate-50 border-slate-200 focus:ring-emerald-500/10'}`} value={formData.avgPurchasePrice} onChange={e => setFormData({...formData, avgPurchasePrice: e.target.value})} />
            </div>
          </div>

          <div className="pt-10 flex gap-6">
            <button type="submit" className={`flex-1 font-black py-7 rounded-[2.5rem] shadow-2xl transition-all flex items-center justify-center gap-4 text-xl hover:scale-[1.02] active:scale-[0.98] ${isEditing ? 'bg-blue-600 shadow-blue-500/20' : 'bg-emerald-600 shadow-emerald-500/20'} text-white`}>
              <Save size={28} /> {isEditing ? 'تحديث الأصل' : 'تأكيد الإضافة'}
            </button>
            <button type="button" onClick={onClose} className={`px-14 font-black rounded-[2.5rem] transition-all ${theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>إلغاء</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const DeleteConfirmModal: React.FC<{ onClose: () => void; onConfirm: () => void; assetName: string; theme: 'light' | 'dark'; }> = ({ onClose, onConfirm, assetName, theme }) => (
  <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl text-right animate-in fade-in duration-300" dir="rtl">
    <div className={`w-full max-w-xl rounded-[4.5rem] shadow-2xl p-16 text-center animate-in zoom-in-95 duration-200 border-4 ${theme === 'dark' ? 'bg-slate-900 border-red-900/20' : 'bg-white border-red-50'}`}>
      <div className={`w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-12 shadow-inner ${theme === 'dark' ? 'bg-red-900/20 text-red-400' : 'bg-red-50 text-red-500'}`}><Trash2 size={56} /></div>
      <h3 className="text-3xl font-black mb-6 tracking-tighter">هل تود الحذف فعلاً؟</h3>
      <p className={`text-lg mb-14 leading-relaxed font-bold px-4 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>سيتم حذف <span className={`font-black underline decoration-red-500 ${theme === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>"{assetName}"</span> من محفظتك الاستثمارية. هذا الإجراء نهائي.</p>
      <div className="flex gap-5">
        <button onClick={onConfirm} className="flex-1 bg-red-500 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-red-100 hover:bg-red-600 transition-all">نعم، احذف الأصل</button>
        <button onClick={onClose} className={`flex-1 font-black py-6 rounded-[2rem] transition-all ${theme === 'dark' ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>تراجع</button>
      </div>
    </div>
  </div>
);

export default App;
