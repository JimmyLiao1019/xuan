
import React, { useState } from 'react';
import { ServiceProduct } from '../types';

interface Props {
  services: ServiceProduct[];
  setServices: React.Dispatch<React.SetStateAction<ServiceProduct[]>>;
}

export const ServiceManager: React.FC<Props> = ({ services, setServices }) => {
  const [newProd, setNewProd] = useState<Partial<ServiceProduct>>({});

  const addProduct = () => {
    if (!newProd.name || !newProd.code) return alert('代號與名稱為必填');
    setServices([...services, { ...newProd as ServiceProduct, id: Date.now().toString() }]);
    setNewProd({});
  };

  const removeProduct = (id: string) => {
    setServices(services.filter(s => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
          <span className="p-2 bg-indigo-100 rounded-lg">📦</span> 新增商品/服務
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input type="text" placeholder="商品代號" value={newProd.code || ''} onChange={e => setNewProd({...newProd, code: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="商品名稱" value={newProd.name || ''} onChange={e => setNewProd({...newProd, name: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500 md:col-span-2" />
          <input type="number" placeholder="預設單價" value={newProd.unitPrice || ''} onChange={e => setNewProd({...newProd, unitPrice: parseFloat(e.target.value)})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <textarea placeholder="預設備註細節" value={newProd.note || ''} onChange={e => setNewProd({...newProd, note: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500 md:col-span-3 h-12" />
          <button onClick={addProduct} className="bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition">加入服務庫</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map(s => (
          <div key={s.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-start group hover:border-indigo-300 transition-all">
            <div>
              <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full text-slate-400 font-mono">{s.code}</span>
              <h3 className="font-bold text-slate-700 mt-1">{s.name}</h3>
              <p className="text-indigo-600 font-black text-lg mt-2">${s.unitPrice.toLocaleString()}</p>
              <p className="text-xs text-slate-400 mt-2 italic">{s.note}</p>
            </div>
            <button onClick={() => removeProduct(s.id)} className="text-slate-300 hover:text-red-500 transition p-2 opacity-0 group-hover:opacity-100">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
