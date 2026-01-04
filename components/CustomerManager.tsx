
import React, { useState } from 'react';
import { Customer } from '../types';

interface Props {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
}

export const CustomerManager: React.FC<Props> = ({ customers, setCustomers }) => {
  const [newCust, setNewCust] = useState<Partial<Customer>>({});

  const addCustomer = () => {
    if (!newCust.name) return alert('公司全名為必填');
    setCustomers([...customers, { ...newCust as Customer, id: Date.now().toString() }]);
    setNewCust({});
  };

  const removeCustomer = (id: string) => {
    setCustomers(customers.filter(c => c.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
          <span className="p-2 bg-indigo-100 rounded-lg">➕</span> 新增常用客戶
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input type="text" placeholder="公司全名 (必填)" value={newCust.name || ''} onChange={e => setNewCust({...newCust, name: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="統一編號" value={newCust.taxId || ''} onChange={e => setNewCust({...newCust, taxId: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="聯絡人" value={newCust.contactPerson || ''} onChange={e => setNewCust({...newCust, contactPerson: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <input type="text" placeholder="公司地址" value={newCust.address || ''} onChange={e => setNewCust({...newCust, address: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500 md:col-span-2" />
          <input type="text" placeholder="電話" value={newCust.phone || ''} onChange={e => setNewCust({...newCust, phone: e.target.value})} className="border p-3 rounded-xl outline-none focus:border-indigo-500" />
          <button onClick={addCustomer} className="md:col-span-3 bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition">建立客戶檔案</button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <h2 className="text-xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
          <span className="p-2 bg-indigo-100 rounded-lg">📋</span> 現有客戶名單
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b">
              <tr className="text-xs text-slate-400 font-black uppercase tracking-widest">
                <th className="p-4">公司名稱</th>
                <th className="p-4">統編</th>
                <th className="p-4">聯絡人</th>
                <th className="p-4">地址</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map(c => (
                <tr key={c.id} className="hover:bg-indigo-50/30 transition-colors">
                  <td className="p-4 font-bold text-slate-700">{c.name}</td>
                  <td className="p-4 text-sm text-slate-500">{c.taxId || '---'}</td>
                  <td className="p-4 text-sm text-slate-700">{c.contactPerson}</td>
                  <td className="p-4 text-xs text-slate-400">{c.address}</td>
                  <td className="p-4 text-right">
                    <button onClick={() => removeCustomer(c.id)} className="text-red-400 hover:text-red-600 transition">刪除</button>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr><td colSpan={5} className="p-10 text-center text-slate-400">目前尚無常用客戶資料</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
