
import React, { useState, useMemo } from 'react';
import { QuoteData } from '../types';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface Props {
  history: QuoteData[];
  onLoadQuote: (quote: QuoteData) => void;
  onDeleteQuote: (quoteId: string) => void;
}

type FilterType = 'all' | 'year' | 'month' | 'range';

const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

export const QuoteHistory: React.FC<Props> = ({ history = [], onLoadQuote, onDeleteQuote }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof QuoteData; direction: 'asc' | 'desc' }>({ key: 'executionDate', direction: 'desc' });
  
  // 初始化時間 (使用本地時間，避免時區導致日期錯誤)
  const now = new Date();
  const currentYear = now.getFullYear().toString();
  const currentMonth = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;

  // 時間篩選狀態
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth); // YYYY-MM
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // 取得資料中所有的年份，供下拉選單使用
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    history.forEach(q => {
      const date = q.executionDate || q.quoteDate;
      if (date) years.add(date.substring(0, 4));
    });
    // 加入當前年份以免選單為空
    years.add(currentYear);
    return Array.from(years).sort().reverse();
  }, [history, currentYear]);

  // 1. 篩選資料 (同時處理文字搜尋與時間篩選)
  const filteredData = useMemo(() => {
    return history.filter(item => {
      // A. 文字搜尋
      const term = searchTerm.toLowerCase();
      const matchesText = 
        (item.quoteId || '').toLowerCase().includes(term) ||
        (item.activityName || '').toLowerCase().includes(term) ||
        (item.companyName || '').toLowerCase().includes(term) ||
        (item.contactPerson || '').toLowerCase().includes(term);

      if (!matchesText) return false;

      // B. 時間篩選
      const itemDate = item.executionDate || item.quoteDate; // 優先使用執行日期
      if (!itemDate) return false;

      switch (filterType) {
        case 'year':
          return itemDate.startsWith(selectedYear);
        case 'month':
          return itemDate.startsWith(selectedMonth); // selectedMonth 格式為 "YYYY-MM"
        case 'range':
          if (!dateRange.start || !dateRange.end) return true;
          return itemDate >= dateRange.start && itemDate <= dateRange.end;
        case 'all':
        default:
          return true;
      }
    });
  }, [history, searchTerm, filterType, selectedYear, selectedMonth, dateRange]);

  // 2. 排序資料
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key] || '';
      const bValue = b[sortConfig.key] || '';
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const requestSort = (key: keyof QuoteData) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // 3. 計算財務統計與圓餅圖數據
  const stats = useMemo(() => {
    let totalRevenue = 0;
    let totalProfit = 0;
    const groupMap: { [key: string]: number } = {};

    // 決定分組依據：如果是看全年/全部，依「月份」分組；如果是看單月/區間，依「客戶」分組
    const groupBy = (filterType === 'all' || filterType === 'year') ? 'month' : 'customer';

    filteredData.forEach(quote => {
      // 營收
      const subtotal = quote.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
      const tax = Math.round(subtotal * quote.taxRate);
      const revenue = subtotal + tax;
      
      // 成本
      const cost = (quote.internalCosts || []).reduce((sum, c) => sum + c.amount, 0);
      
      // 利潤
      const profit = revenue - cost;

      totalRevenue += revenue;
      totalProfit += profit;

      // 累積圖表數據
      let key = '';
      if (groupBy === 'month') {
        const dateStr = quote.executionDate || quote.quoteDate;
        key = dateStr ? dateStr.substring(0, 7) : '未知日期';
      } else {
        key = quote.companyName || '散客/未填寫';
      }
      
      if (!groupMap[key]) groupMap[key] = 0;
      groupMap[key] += profit;
    });

    // 轉換為 Recharts 格式 (只取前 10 大，避免餅圖太碎)
    let chartData = Object.entries(groupMap)
      .map(([name, value]) => ({ name, value }))
      .filter(item => item.value > 0); // 只顯示有正利潤的項目

    if (groupBy === 'month') {
        // 月份：依時間正序 (1月 -> 12月)
        chartData.sort((a, b) => a.name.localeCompare(b.name));
    } else {
        // 客戶：依利潤高低
        chartData.sort((a, b) => b.value - a.value);
    }

    const avgMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';

    return { totalRevenue, totalProfit, avgMargin, chartData, groupBy };
  }, [filteredData, filterType]);

  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;

  return (
    <div className="space-y-6">
      {/* 篩選控制器 */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            <span className="text-sm font-bold text-slate-500 whitespace-nowrap">📅 篩選範圍：</span>
            <div className="flex bg-slate-100 rounded-lg p-1">
                {(['all', 'year', 'month', 'range'] as FilterType[]).map((type) => (
                    <button
                        key={type}
                        onClick={() => setFilterType(type)}
                        className={`px-4 py-1.5 rounded-md text-sm font-bold transition whitespace-nowrap ${
                            filterType === type 
                            ? 'bg-white text-indigo-600 shadow-sm' 
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        {type === 'all' && '全部紀錄'}
                        {type === 'year' && '年度檢視'}
                        {type === 'month' && '月份檢視'}
                        {type === 'range' && '自訂區間'}
                    </button>
                ))}
            </div>
        </div>

        {/* 依據選擇的類型顯示對應的輸入框 */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            {filterType === 'year' && (
                <select 
                    value={selectedYear} 
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500 bg-white font-bold text-slate-700"
                >
                    {availableYears.map(y => (
                        <option key={y} value={y}>{y} 年</option>
                    ))}
                </select>
            )}

            {filterType === 'month' && (
                <input 
                    type="month" 
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="border border-slate-200 rounded-lg px-3 py-2 outline-none focus:border-indigo-500 bg-white font-bold text-slate-700"
                />
            )}

            {filterType === 'range' && (
                <div className="flex items-center gap-2">
                    <input 
                        type="date" 
                        value={dateRange.start}
                        onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                        className="border border-slate-200 rounded-lg px-2 py-2 outline-none focus:border-indigo-500 text-sm"
                    />
                    <span className="text-slate-400">~</span>
                    <input 
                        type="date" 
                        value={dateRange.end}
                        onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                        className="border border-slate-200 rounded-lg px-2 py-2 outline-none focus:border-indigo-500 text-sm"
                    />
                </div>
            )}
        </div>
      </div>

      {/* 統計與圖表區塊 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 左側：關鍵指標 */}
        <div className="space-y-4">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                <div className="absolute right-0 top-0 p-4 opacity-10 text-6xl">💰</div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">
                    總營收 ({filterType === 'all' ? '全部' : filterType === 'year' ? selectedYear : filterType === 'month' ? selectedMonth : '區間'})
                </h3>
                <p className="text-3xl font-black text-indigo-900">{formatCurrency(stats.totalRevenue)}</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
                <div className="absolute right-0 top-0 p-4 opacity-10 text-6xl">📈</div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">
                   總利潤 (淨利)
                </h3>
                <p className="text-3xl font-black text-green-600">{formatCurrency(stats.totalProfit)}</p>
                <p className="text-xs text-slate-400 mt-2">平均毛利率: <span className="font-bold text-slate-600">{stats.avgMargin}%</span></p>
            </div>
        </div>

        {/* 右側：動態圓餅圖 */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[350px]">
            <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2 flex-shrink-0">
                <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">📊</span> 
                {stats.groupBy === 'month' ? '月份利潤趨勢' : '客戶利潤佔比 (前10大)'}
            </h3>
            <div className="flex-1 w-full relative">
                {stats.chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.chartData.slice(0, 10)} 
                                cx="50%"
                                cy="50%"
                                labelLine={true}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {stats.chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value: number) => formatCurrency(value)} />
                            <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '12px' }} />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                        <span className="text-4xl mb-2">📉</span>
                        <p className="italic">此範圍無獲利資料</p>
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* 下方清單區塊 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* 搜尋列 */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <h2 className="text-xl font-bold text-indigo-900 flex items-center gap-2">
                <span className="p-2 bg-indigo-100 rounded-lg">📑</span> 明細列表 ({filteredData.length})
            </h2>
            <div className="relative w-full md:w-80">
                <span className="absolute left-3 top-2.5 text-slate-400">🔍</span>
                <input 
                    type="text" 
                    placeholder="搜尋單號、名稱..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 transition"
                />
            </div>
        </div>

        {/* 表格 */}
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                    <tr className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4 cursor-pointer hover:text-indigo-600" onClick={() => requestSort('executionDate')}>
                            執行/報價日期 {sortConfig.key === 'executionDate' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                        </th>
                        <th className="p-4 cursor-pointer hover:text-indigo-600" onClick={() => requestSort('quoteId')}>
                            報價單號
                        </th>
                        <th className="p-4 cursor-pointer hover:text-indigo-600" onClick={() => requestSort('activityName')}>
                            活動名稱 / 客戶
                        </th>
                        <th className="p-4 text-right">總金額</th>
                        <th className="p-4 text-right">利潤</th>
                        <th className="p-4 text-center">操作</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                    {sortedData.map((quote) => {
                        const subtotal = quote.items.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
                        const total = Math.round(subtotal * (1 + quote.taxRate));
                        const cost = (quote.internalCosts || []).reduce((s, c) => s + c.amount, 0);
                        const profit = total - cost;

                        return (
                            <tr key={quote.quoteId} className="hover:bg-indigo-50/30 transition-colors group">
                                <td className="p-4 font-mono text-slate-600">
                                    {quote.executionDate || quote.quoteDate}
                                </td>
                                <td className="p-4 font-mono font-bold text-indigo-700">
                                    {quote.quoteId}
                                </td>
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{quote.activityName}</div>
                                    <div className="text-xs text-slate-500">{quote.companyName}</div>
                                </td>
                                <td className="p-4 text-right font-medium">
                                    {formatCurrency(total)}
                                </td>
                                <td className={`p-4 text-right font-bold ${profit > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                    {formatCurrency(profit)}
                                </td>
                                <td className="p-4 text-center">
                                    <div className="flex justify-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                        <button 
                                            onClick={() => onLoadQuote(quote)}
                                            className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-md text-xs font-bold hover:bg-indigo-200"
                                            title="載入至編輯器"
                                        >
                                            編輯/檢視
                                        </button>
                                        <button 
                                            onClick={() => onDeleteQuote(quote.quoteId)}
                                            className="text-slate-400 hover:text-red-500 p-1"
                                            title="刪除紀錄"
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                    {sortedData.length === 0 && (
                        <tr>
                            <td colSpan={6} className="p-12 text-center text-slate-400">
                                沒有符合篩選條件的報價單
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};
