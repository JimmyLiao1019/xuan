
import React, { useState, useEffect } from 'react';
import { QuoteForm } from './components/QuoteForm';
import { QuotePreview } from './components/QuotePreview';
import { SetupGuide } from './components/SetupGuide';
import { CustomerManager } from './components/CustomerManager';
import { ServiceManager } from './components/ServiceManager';
import { StaffManager } from './components/StaffManager';
import { QuoteHistory } from './components/QuoteHistory';
import { QuoteData, QuoteItem, Customer, ServiceProduct, Staff } from './types';
import { saveToGoogleSheets } from './services/googleSheets';

// Declare html2canvas globally
declare const html2canvas: any;

const INITIAL_SERVICES: ServiceProduct[] = [
  { id: 'p1', code: 'Xuan-Photo-01', name: '活動平面拍照(四小時一班)', unitPrice: 8000, note: '單攝影師雙機拍攝' },
  { id: 'p2', code: 'Xuan-Photo-02', name: '活動平面拍照(八小時兩班)', unitPrice: 12000, note: '單攝影師雙機拍攝' },
  { id: 'p3', code: 'Xuan-Photo-03', name: '活動平面拍照(大全天專案)', unitPrice: 12000, note: '單攝影師雙機拍攝' },
  { id: 'p4', code: 'Xuan-Photo-04', name: '平面拍照超時費', unitPrice: 1000, note: '20分鐘內免計，超過20分鐘以一小時計' },
  { id: 'v1', code: 'Xuan-Video-01', name: '活動錄影拍攝(四小時一班)', unitPrice: 18000, note: '單動態攝影師含後製剪輯' },
  { id: 'v2', code: 'Xuan-Video-02', name: '活動錄影拍攝(八小時兩班)', unitPrice: 24000, note: '單動態攝影師含後製剪輯' },
  { id: 'v3', code: 'Xuan-Video-03', name: '活動錄影拍攝(大全天專案)', unitPrice: 24000, note: '單動態攝影師含後製剪輯' },
  { id: 'v4', code: 'Xuan-Video-04', name: '錄影拍攝超時費', unitPrice: 1500, note: '20分鐘內免計，超過20分鐘以一小時計' },
];

const INITIAL_QUOTE: QuoteData = {
  activityName: '',
  companyName: '',
  companyAddress: '',
  taxId: '',
  phone: '',
  fax: '',
  email: '',
  quoteId: `QUOTE-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-001`,
  quoteDate: new Date().toISOString().slice(0, 10),
  contactPerson: '',
  contactPhone: '',
  expiryDate: '',
  executionDate: '',
  executionLocation: '',
  items: [{ id: '1', code: '', name: '', spec: '', unitPrice: 0, quantity: 1, note: '' }],
  taxType: '營業稅',
  taxRate: 0.05,
  bankName: '第一銀行五福分行(007)',
  bankAccount: '708-10-080252',
  accountName: '炫冉影像工作室',
  serviceDescription: '※ 平面攝影師會搭配雙機，以利活動取景拍攝。\n※ 動態攝影師會以穩定器方式於現場走動拍攝，另外還會再架設一台定點錄影機，紀錄會議全程。\n※ 確定場地與動線後，會視現場狀況架設額外閃燈提供充足光源。',
  notes: '※ 若有當天詳細的流程表，請事先提供一份給敝司，以利攝影師能掌握現場流程。\n※ 成品製作時間，照片於會後一個工作天後提供，影片剪輯則於三至五個工作天後提供。',
  depositPercent: 0.3,
  staffName: '',
  internalCosts: [] // 初始化內部成本
};

const App: React.FC = () => {
  const [quote, setQuote] = useState<QuoteData>(INITIAL_QUOTE);
  // 設定預設內建的 GAS URL
  const [gasUrl, setGasUrl] = useState<string>(localStorage.getItem('gasUrl') || 'https://script.google.com/macros/s/AKfycbxAeNxtkyZ-6BekWdONpcfO9jgF7GXUpxMCA71fw5J84uMVpme4lTMykw9QZ4DV0oc/exec');
  const [customers, setCustomers] = useState<Customer[]>(JSON.parse(localStorage.getItem('customers') || '[]'));
  const [services, setServices] = useState<ServiceProduct[]>(JSON.parse(localStorage.getItem('services') || JSON.stringify(INITIAL_SERVICES)));
  const [staffList, setStaffList] = useState<Staff[]>(JSON.parse(localStorage.getItem('staffList') || '[]'));
  // 新增：歷史報價紀錄狀態
  const [quoteHistory, setQuoteHistory] = useState<QuoteData[]>(JSON.parse(localStorage.getItem('quoteHistory') || '[]'));
  
  const [isSaving, setIsSaving] = useState(false);
  const [view, setView] = useState<'form' | 'preview' | 'setup' | 'customers' | 'services' | 'staff' | 'history'>('form');

  useEffect(() => { localStorage.setItem('gasUrl', gasUrl); }, [gasUrl]);
  useEffect(() => { localStorage.setItem('customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('services', JSON.stringify(services)); }, [services]);
  useEffect(() => { localStorage.setItem('staffList', JSON.stringify(staffList)); }, [staffList]);
  // 新增：監聽歷史紀錄變動並存檔
  useEffect(() => { localStorage.setItem('quoteHistory', JSON.stringify(quoteHistory)); }, [quoteHistory]);

  // 確保舊資料載入時有 internalCosts 欄位
  useEffect(() => {
    if (!quote.internalCosts) {
      setQuote(prev => ({ ...prev, internalCosts: [] }));
    }
  }, []);

  const handleSave = async () => {
    if (!gasUrl) { alert('請先在設定頁面填寫 Google Apps Script URL'); setView('setup'); return; }
    setIsSaving(true);
    try {
      // 1. 同步至 Google Sheets
      const success = await saveToGoogleSheets(gasUrl, quote);
      
      if (success) {
        // 2. 成功後，更新本地歷史紀錄
        setQuoteHistory(prev => {
          // 檢查是否已存在相同的 Quote ID
          const index = prev.findIndex(q => q.quoteId === quote.quoteId);
          if (index >= 0) {
            const newHistory = [...prev];
            newHistory[index] = quote; // 更新既有
            return newHistory;
          } else {
            return [quote, ...prev]; // 新增至最前
          }
        });

        alert('報價單已成功同步至 Google 試算表，並更新至本地歷史紀錄！');
      } else {
        alert('同步失敗，請檢查 URL 是否正確。');
      }
    } catch (error) { 
      alert('發生錯誤：' + (error as Error).message); 
    }
    finally { setIsSaving(false); }
  };

  const handleLoadQuote = (selectedQuote: QuoteData) => {
    if (confirm('確定要載入這份報價單嗎？目前的編輯內容將會被覆蓋。')) {
      setQuote(selectedQuote);
      setView('form');
      window.scrollTo(0, 0);
    }
  };

  const handleDeleteQuote = (quoteId: string) => {
    if (confirm('確定要刪除此筆歷史紀錄嗎？(注意：這不會刪除 Google 試算表上的資料)')) {
      setQuoteHistory(prev => prev.filter(q => q.quoteId !== quoteId));
    }
  };

  const handleDownloadJpg = async () => {
    const element = document.getElementById('quote-preview');
    if (element && typeof html2canvas !== 'undefined') {
      try {
        const canvas = await html2canvas(element, {
          scale: 2, // 提高解析度
          useCORS: true, // 允許跨域圖片 (若 Logo 是外部連結)
          backgroundColor: '#ffffff'
        });
        
        const link = document.createElement('a');
        const filename = `${quote.quoteId}_${quote.companyName || '報價單'}.jpg`;
        link.download = filename;
        link.href = canvas.toDataURL('image/jpeg', 0.9);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error(err);
        alert('圖片產生失敗，請確認 Logo 圖片網址是否允許跨域存取，或稍後再試。');
      }
    } else {
      alert('請確認頁面載入完成，或檢查網路連線 (需載入繪圖元件)。');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-indigo-950 text-white p-2 sticky top-0 z-50 shadow-xl no-print">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">📸</span>
            <h1 className="text-lg font-black tracking-tight">炫冉影像 <span className="text-indigo-300 font-normal">管理系統</span></h1>
          </div>
          <nav className="flex flex-wrap justify-center gap-1">
            {[
              { id: 'form', label: '資料輸入', icon: '📝' },
              { id: 'preview', label: '預覽列印', icon: '🖨️' },
              { id: 'history', label: '報價單明細', icon: '📑' }, // 新增分頁
              { id: 'customers', label: '客戶管理', icon: '🏢' },
              { id: 'services', label: '服務項目', icon: '🛒' },
              { id: 'staff', label: '拍攝人員', icon: '👥' },
              { id: 'setup', label: '系統設定', icon: '⚙️' },
            ].map((btn) => (
              <button 
                key={btn.id}
                onClick={() => setView(btn.id as any)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${view === btn.id ? 'bg-indigo-700 shadow-inner' : 'hover:bg-indigo-800 text-indigo-100'}`}
              >
                <span>{btn.icon}</span> {btn.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 mt-4">
        {view === 'form' && (
          <QuoteForm 
            data={quote} 
            onChange={setQuote} 
            onSave={handleSave} 
            isSaving={isSaving}
            customers={customers}
            setCustomers={setCustomers}
            services={services}
            setServices={setServices}
            staffList={staffList}
            setStaffList={setStaffList}
          />
        )}
        {view === 'preview' && <QuotePreview data={quote} />}
        {view === 'history' && (
          <QuoteHistory 
            history={quoteHistory} 
            onLoadQuote={handleLoadQuote}
            onDeleteQuote={handleDeleteQuote}
          />
        )}
        {view === 'customers' && <CustomerManager customers={customers} setCustomers={setCustomers} />}
        {view === 'services' && <ServiceManager services={services} setServices={setServices} />}
        {view === 'staff' && (
          <StaffManager 
            staffList={staffList} 
            setStaffList={setStaffList} 
            quoteHistory={quoteHistory} 
          />
        )}
        {view === 'setup' && <SetupGuide gasUrl={gasUrl} onUrlChange={setGasUrl} />}
      </main>

      {view === 'preview' && (
        <div className="fixed bottom-6 right-6 flex space-x-4 no-print">
          <button onClick={handleDownloadJpg} className="bg-green-600 text-white px-6 py-3 rounded-full shadow-2xl hover:bg-green-700 transition flex items-center font-bold">
            🖼️ 下載 JPG 圖
          </button>
          <button onClick={handleSave} disabled={isSaving} className="bg-indigo-600 text-white px-6 py-3 rounded-full shadow-2xl hover:bg-indigo-700 transition flex items-center font-bold disabled:opacity-50">
            {isSaving ? '⏳ 同步中...' : '☁️ 同步至雲端'}
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
