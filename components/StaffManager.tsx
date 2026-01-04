
import React, { useState } from 'react';
import { Staff, QuoteData } from '../types';

interface Props {
  staffList: Staff[];
  setStaffList: React.Dispatch<React.SetStateAction<Staff[]>>;
  quoteHistory: QuoteData[];
}

export const StaffManager: React.FC<Props> = ({ staffList, setStaffList, quoteHistory }) => {
  const [newStaff, setNewStaff] = useState<Partial<Staff>>({});

  const addStaff = () => {
    if (!newStaff.name) return alert('姓名為必填');
    setStaffList([...staffList, { ...newStaff as Staff, id: Date.now().toString() }]);
    setNewStaff({});
  };

  const removeStaff = (id: string) => {
    if (confirm('確定要刪除這位拍攝人員嗎？')) {
      setStaffList(staffList.filter(s => s.id !== id));
    }
  };

  // 計算該人員的歷史數據
  const getStaffStats = (staffName: string) => {
    let totalAmount = 0;
    let paidAmount = 0;
    const cases: { date: string; name: string; amount: number; isPaid: boolean; quoteId: string }[] = [];

    quoteHistory.forEach(quote => {
      // 在每張報價單的內部成本中尋找此人
      const costs = quote.internalCosts || [];
      costs.forEach(cost => {
        if (cost.name === staffName) {
          totalAmount += cost.amount;
          if (cost.isPaid) paidAmount += cost.amount;
          cases.push({
            date: quote.executionDate || quote.quoteDate,
            name: quote.activityName || '(未命名活動)',
            amount: cost.amount,
            isPaid: cost.isPaid,
            quoteId: quote.quoteId
          });
        }
      });
    });

    // 依日期排序，新的在前
    cases.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return { totalAmount, paidAmount, cases };
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 max-w-2xl mx-auto">
        <h2 className="text-xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
          <span className="p-2 bg-indigo-100 rounded-lg">👨‍💼</span> 新增拍攝人員
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input type="text" placeholder="姓名" value={newStaff.name || ''} onChange={e => setNewStaff({...newStaff, name: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="職稱 (如：行政、平面攝影師)" value={newStaff.title || ''} onChange={e => setNewStaff({...newStaff, title: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="聯絡電話" value={newStaff.phone || ''} onChange={e => setNewStaff({...newStaff, phone: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500 md:col-span-2" />
          <button onClick={addStaff} className="md:col-span-2 bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition">加入拍攝人員名單</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {staffList.map(s => {
          const stats = getStaffStats(s.name);
          return (
            <div key={s.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 group hover:shadow-md transition">
              <div className="flex flex-col md:flex-row gap-6">
                {/* 人員基本資料 */}
                <div className="flex items-start gap-4 md:w-1/3 border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-4">
                  <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-2xl flex-shrink-0">
                    {s.name[0]}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-slate-800 text-lg">{s.name}</h3>
                        <p className="text-xs text-indigo-500 font-bold uppercase tracking-wider mt-1">{s.title}</p>
                      </div>
                      <button onClick={() => removeStaff(s.id)} className="text-slate-300 hover:text-red-500 transition">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                      </button>
                    </div>
                    <p className="text-sm text-slate-500 mt-2 flex items-center gap-1">
                      📞 {s.phone || '無電話資料'}
                    </p>
                  </div>
                </div>

                {/* 統計數據 */}
                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100">
                      <p className="text-xs text-indigo-400 font-bold uppercase">累積接案總額</p>
                      <p className="text-xl font-black text-indigo-700">${stats.totalAmount.toLocaleString()}</p>
                    </div>
                    <div className="bg-green-50/50 p-3 rounded-xl border border-green-100">
                      <p className="text-xs text-green-600 font-bold uppercase">已支付款項</p>
                      <p className="text-xl font-black text-green-700">${stats.paidAmount.toLocaleString()}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">近期參與案件列表 ({stats.cases.length})</h4>
                    <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                      {stats.cases.length > 0 ? (
                        stats.cases.map((c, idx) => (
                          <div key={`${c.quoteId}-${idx}`} className="flex justify-between items-center text-sm p-2 bg-slate-50 rounded-lg border border-slate-100">
                            <div className="flex flex-col">
                                <span className="font-bold text-slate-700 line-clamp-1">{c.name}</span>
                                <span className="text-[10px] text-slate-400">{c.date}</span>
                            </div>
                            <div className="text-right">
                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${c.isPaid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                    ${c.amount.toLocaleString()}
                                </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 italic">尚未有參與案件紀錄</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {staffList.length === 0 && (
          <div className="text-center p-10 text-slate-400 bg-white/50 rounded-2xl border-2 border-dashed">
            尚未新增任何拍攝人員資訊
          </div>
        )}
      </div>
      
      {quoteHistory.length === 0 && (
        <div className="text-center text-xs text-slate-400 mt-4">
           ※ 提示：系統會於每次點擊「儲存並同步至雲端」時，自動累積此處的統計數據。
        </div>
      )}
    </div>
  );
};
