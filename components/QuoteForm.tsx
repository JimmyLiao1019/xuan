
import React, { useState } from 'react';
import { QuoteData, QuoteItem, Customer, ServiceProduct, Staff, InternalCostItem } from '../types';

interface Props {
  data: QuoteData;
  onChange: (data: QuoteData) => void;
  onSave: () => void;
  isSaving: boolean;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  services: ServiceProduct[];
  setServices: React.Dispatch<React.SetStateAction<ServiceProduct[]>>;
  staffList: Staff[];
  setStaffList: React.Dispatch<React.SetStateAction<Staff[]>>;
}

export const QuoteForm: React.FC<Props> = ({ data, onChange, onSave, isSaving, customers, setCustomers, services, setServices, staffList, setStaffList }) => {
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCust, setNewCust] = useState<Partial<Customer>>({});

  const [showServiceModal, setShowServiceModal] = useState(false);
  const [newService, setNewService] = useState<Partial<ServiceProduct>>({});

  const [showStaffModal, setShowStaffModal] = useState(false);
  const [newStaff, setNewStaff] = useState<Partial<Staff>>({});

  // 計算金額相關 (用於即時顯示利潤)
  const revenueSubtotal = data.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const revenueTax = Math.round(revenueSubtotal * data.taxRate);
  const revenueTotal = revenueSubtotal + revenueTax;
  
  const totalCost = (data.internalCosts || []).reduce((sum, item) => sum + item.amount, 0);
  const estimatedProfit = revenueTotal - totalCost;
  const profitMargin = revenueTotal > 0 ? (estimatedProfit / revenueTotal * 100).toFixed(1) : '0.0';

  // 輔助函數：從內部成本列表產生唯一的拍攝人員字串
  const generateStaffName = (costs: InternalCostItem[]) => {
    const names = costs.map(c => c.name).filter(n => n && n.trim() !== '');
    // 使用 Set 去除重複，然後用 "、" 連接
    return Array.from(new Set(names)).join('、');
  };

  const updateField = (field: keyof QuoteData, value: any) => {
    onChange({ ...data, [field]: value });
  };

  const updateItem = (index: number, field: keyof QuoteItem, value: any) => {
    const newItems = [...data.items];
    newItems[index] = { ...newItems[index], [field]: value };
    onChange({ ...data, items: newItems });
  };

  const updateCostItem = (index: number, field: keyof InternalCostItem, value: any) => {
    const newCosts = [...(data.internalCosts || [])];
    newCosts[index] = { ...newCosts[index], [field]: value };
    
    // 如果修改的是姓名，則同步更新 staffName
    const updates: Partial<QuoteData> = { internalCosts: newCosts };
    if (field === 'name') {
      updates.staffName = generateStaffName(newCosts);
    }
    onChange({ ...data, ...updates });
  };

  const addCostItem = () => {
    const newItem: InternalCostItem = {
      id: Date.now().toString(),
      name: '',
      job: '',
      amount: 0,
      paymentMethod: '現金',
      isPaid: false
    };
    const newCosts = [...(data.internalCosts || []), newItem];
    // 新增時不需要更新 staffName，因為名字還是空的
    onChange({ ...data, internalCosts: newCosts });
  };

  const removeCostItem = (index: number) => {
    const newCosts = (data.internalCosts || []).filter((_, i) => i !== index);
    onChange({ 
      ...data, 
      internalCosts: newCosts,
      staffName: generateStaffName(newCosts) // 移除時同步更新
    });
  };

  const handleCustomerSelect = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      onChange({
        ...data,
        companyName: customer.name,
        companyAddress: customer.address,
        taxId: customer.taxId,
        phone: customer.phone,
        email: customer.email,
        contactPerson: customer.contactPerson
      });
    }
  };

  // 處理從上方下拉選單快速新增服務項目
  const handleAddServiceItem = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    if (service) {
      const newItem: QuoteItem = {
        id: Date.now().toString(),
        code: service.code,
        name: service.name,
        spec: '',
        unitPrice: service.unitPrice,
        quantity: 1,
        note: service.note
      };
      onChange({ ...data, items: [...data.items, newItem] });
    }
  };

  const handleSaveNewCustomer = () => {
    if (!newCust.name) {
      alert('請填寫公司名稱');
      return;
    }
    const customerToAdd: Customer = {
      id: Date.now().toString(),
      name: newCust.name || '',
      address: newCust.address || '',
      taxId: newCust.taxId || '',
      phone: newCust.phone || '',
      email: newCust.email || '',
      contactPerson: newCust.contactPerson || ''
    };

    setCustomers(prev => [...prev, customerToAdd]);

    onChange({
      ...data,
      companyName: customerToAdd.name,
      companyAddress: customerToAdd.address,
      taxId: customerToAdd.taxId,
      phone: customerToAdd.phone,
      email: customerToAdd.email,
      contactPerson: customerToAdd.contactPerson
    });

    setShowCustomerModal(false);
    setNewCust({});
    alert(`已新增客戶「${customerToAdd.name}」並自動帶入資料！`);
  };

  const handleSaveNewService = () => {
    if (!newService.name || !newService.code) {
      alert('請填寫服務代號與名稱');
      return;
    }
    const serviceToAdd: ServiceProduct = {
      id: Date.now().toString(),
      code: newService.code || '',
      name: newService.name || '',
      unitPrice: newService.unitPrice || 0,
      note: newService.note || ''
    };

    // 1. 新增至全域服務列表
    setServices(prev => [...prev, serviceToAdd]);

    // 2. 自動新增為目前報價單的一列
    const newItem: QuoteItem = {
      id: Date.now().toString(),
      code: serviceToAdd.code,
      name: serviceToAdd.name,
      spec: '',
      unitPrice: serviceToAdd.unitPrice,
      quantity: 1,
      note: serviceToAdd.note
    };
    onChange({ ...data, items: [...data.items, newItem] });

    // 3. 關閉視窗
    setShowServiceModal(false);
    setNewService({});
    alert(`已建立服務「${serviceToAdd.name}」並加入下方列表！`);
  };

  const handleSaveNewStaff = () => {
    if (!newStaff.name) {
      alert('人員姓名為必填');
      return;
    }
    const staffToAdd: Staff = {
      id: Date.now().toString(),
      name: newStaff.name || '',
      title: newStaff.title || '',
      phone: newStaff.phone || ''
    };

    setStaffList(prev => [...prev, staffToAdd]);
    setShowStaffModal(false);
    setNewStaff({});
    alert(`已建立人員檔案「${staffToAdd.name}」！您現在可以在下方選單中選擇此人員。`);
  };

  const addItem = () => {
    onChange({
      ...data,
      items: [...data.items, { id: Date.now().toString(), code: '', name: '', spec: '', unitPrice: 0, quantity: 1, note: '' }]
    });
  };

  const removeItem = (index: number) => {
    const newItems = data.items.filter((_, i) => i !== index);
    onChange({ ...data, items: newItems.length ? newItems : [{ id: '1', code: '', name: '', spec: '', unitPrice: 0, quantity: 1, note: '' }] });
  };

  return (
    <div className="space-y-6 relative">
      {/* 新增客戶 Modal */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-xl font-bold text-indigo-900 border-b pb-2">快速新增客戶資料</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-500">公司全名 *</label>
                <input type="text" value={newCust.name || ''} onChange={e => setNewCust({...newCust, name: e.target.value})} className="w-full border p-2 rounded-lg" autoFocus />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-500">公司地址 (將儲存於資料庫)</label>
                <input type="text" value={newCust.address || ''} onChange={e => setNewCust({...newCust, address: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">統一編號</label>
                <input type="text" value={newCust.taxId || ''} onChange={e => setNewCust({...newCust, taxId: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">聯絡電話</label>
                <input type="text" value={newCust.phone || ''} onChange={e => setNewCust({...newCust, phone: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">聯絡人</label>
                <input type="text" value={newCust.contactPerson || ''} onChange={e => setNewCust({...newCust, contactPerson: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">電子信箱</label>
                <input type="email" value={newCust.email || ''} onChange={e => setNewCust({...newCust, email: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowCustomerModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg">取消</button>
              <button onClick={handleSaveNewCustomer} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-bold">儲存並帶入</button>
            </div>
          </div>
        </div>
      )}

      {/* 新增服務 Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-xl font-bold text-indigo-900 border-b pb-2">快速新增服務項目</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-500">服務代號 *</label>
                <input type="text" value={newService.code || ''} onChange={e => setNewService({...newService, code: e.target.value})} className="w-full border p-2 rounded-lg" placeholder="如: Photo-01" autoFocus />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">預設單價</label>
                <input type="number" value={newService.unitPrice || ''} onChange={e => setNewService({...newService, unitPrice: parseFloat(e.target.value)})} className="w-full border p-2 rounded-lg" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-500">服務項目名稱 *</label>
                <input type="text" value={newService.name || ''} onChange={e => setNewService({...newService, name: e.target.value})} className="w-full border p-2 rounded-lg" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-slate-500">預設備註細節</label>
                <textarea value={newService.note || ''} onChange={e => setNewService({...newService, note: e.target.value})} className="w-full border p-2 rounded-lg h-20" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowServiceModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg">取消</button>
              <button onClick={handleSaveNewService} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-bold">儲存並加入</button>
            </div>
          </div>
        </div>
      )}

      {/* 新增人員 Modal */}
      {showStaffModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-xl font-bold text-orange-900 border-b pb-2">建立新人員檔案</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500">姓名 *</label>
                <input type="text" value={newStaff.name || ''} onChange={e => setNewStaff({...newStaff, name: e.target.value})} className="w-full border p-2 rounded-lg" autoFocus placeholder="請輸入全名" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">職稱</label>
                <input type="text" value={newStaff.title || ''} onChange={e => setNewStaff({...newStaff, title: e.target.value})} className="w-full border p-2 rounded-lg" placeholder="如：平面攝影師" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">聯絡電話</label>
                <input type="text" value={newStaff.phone || ''} onChange={e => setNewStaff({...newStaff, phone: e.target.value})} className="w-full border p-2 rounded-lg" placeholder="09xx-xxx-xxx" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button onClick={() => setShowStaffModal(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg">取消</button>
              <button onClick={handleSaveNewStaff} className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-bold">建立檔案</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 客戶資料 */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 md:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b pb-3 flex-wrap gap-2">
            <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
              <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">🏢</span> 客戶資料
            </h2>
            <div className="flex gap-2">
              <select 
                onChange={(e) => handleCustomerSelect(e.target.value)}
                className="text-xs bg-indigo-50 border-indigo-200 text-indigo-700 rounded-md p-1.5 outline-none focus:ring-2 focus:ring-indigo-500 w-40"
              >
                <option value="">快速選取客戶...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button 
                onClick={() => setShowCustomerModal(true)}
                className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-md hover:bg-green-200 transition font-bold flex items-center gap-1"
              >
                <span>➕</span> 新增客戶
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">公司全名</label>
              <input type="text" value={data.companyName} onChange={e => updateField('companyName', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" placeholder="可透過上方選單快速帶入" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">統一編號</label>
              <input type="text" value={data.taxId} onChange={e => updateField('taxId', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">聯絡電話</label>
              <input type="text" value={data.phone} onChange={e => updateField('phone', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">聯絡人</label>
              <input type="text" value={data.contactPerson} onChange={e => updateField('contactPerson', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">電子信箱</label>
              <input type="email" value={data.email} onChange={e => updateField('email', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" />
            </div>
          </div>
        </section>

        {/* 專案與時間資訊 */}
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2 border-b pb-3">
            <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">📅</span> 專案與時間資訊
          </h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">活動名稱</label>
              <input type="text" value={data.activityName} onChange={e => updateField('activityName', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2.5 focus:border-indigo-500 outline-none" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">報價編號</label>
              <input type="text" value={data.quoteId} onChange={e => updateField('quoteId', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2 text-sm outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-2 p-2 bg-indigo-50/50 rounded-xl border border-indigo-100">
              <div>
                <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider">報價日期</label>
                <input type="date" value={data.quoteDate} onChange={e => updateField('quoteDate', e.target.value)} className="w-full mt-1 border border-indigo-200 rounded-lg p-1.5 text-sm outline-none bg-white" />
              </div>
              <div>
                <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider">報價有效期限</label>
                <input type="date" value={data.expiryDate} onChange={e => updateField('expiryDate', e.target.value)} className="w-full mt-1 border border-indigo-200 rounded-lg p-1.5 text-sm outline-none bg-white" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">拍攝執行日期</label>
                <input type="date" value={data.executionDate} onChange={e => updateField('executionDate', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2 text-sm outline-none" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">拍攝地點</label>
                <input type="text" value={data.executionLocation} onChange={e => updateField('executionLocation', e.target.value)} className="w-full mt-1 border border-slate-200 rounded-xl p-2 text-sm outline-none" placeholder="地點名稱" />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">拍攝人員 (由下方內部成本自動同步)</label>
              <input 
                type="text" 
                value={data.staffName} 
                readOnly 
                className="w-full mt-1 border border-slate-200 bg-slate-100 rounded-xl p-2 text-sm outline-none text-slate-600" 
                placeholder="請在下方「內部成本與人員配置」新增人員"
              />
            </div>
          </div>
        </section>
      </div>

      {/* 服務項目 */}
      <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex justify-between items-center border-b pb-3 flex-wrap gap-2">
          <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
            <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">🛒</span> 服務項目
          </h2>
          <div className="flex gap-2">
            <select 
              onChange={(e) => handleAddServiceItem(e.target.value)}
              value=""
              className="text-xs bg-indigo-50 border-indigo-200 text-indigo-700 rounded-lg p-2 outline-none focus:ring-2 focus:ring-indigo-500 min-w-[160px]"
            >
              <option value="">📋 快速新增服務...</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button 
              onClick={() => setShowServiceModal(true)}
              className="text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-md hover:bg-green-200 transition font-bold flex items-center gap-1"
            >
              <span>➕</span> 新增服務
            </button>
            <button onClick={addItem} className="bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition font-bold shadow-md text-xs">
              + 空白項目
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-2">
            <thead>
              <tr className="text-left text-xs font-black text-slate-400 uppercase tracking-widest">
                <th className="px-2">代號</th>
                <th className="px-2">服務項目</th>
                <th className="px-2 w-20">單價</th>
                <th className="px-2 w-16 text-center">數量</th>
                <th className="px-2">備註</th>
                <th className="px-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, index) => (
                <tr key={item.id} className="group hover:bg-slate-50 transition-colors">
                  <td className="px-2"><input type="text" value={item.code} onChange={e => updateItem(index, 'code', e.target.value)} className="w-full border-slate-200 border rounded-lg p-2 text-sm outline-none focus:border-indigo-400" /></td>
                  <td className="px-2"><input type="text" value={item.name} onChange={e => updateItem(index, 'name', e.target.value)} className="w-full border-slate-200 border rounded-lg p-2 text-sm outline-none focus:border-indigo-400" /></td>
                  <td className="px-2"><input type="number" value={item.unitPrice} onChange={e => updateItem(index, 'unitPrice', parseFloat(e.target.value))} className="w-full border-slate-200 border rounded-lg p-2 text-sm outline-none text-right" /></td>
                  <td className="px-2"><input type="number" value={item.quantity} onChange={e => updateItem(index, 'quantity', parseInt(e.target.value))} className="w-full border-slate-200 border rounded-lg p-2 text-sm outline-none text-center" /></td>
                  <td className="px-2"><input type="text" value={item.note} onChange={e => updateItem(index, 'note', e.target.value)} className="w-full border-slate-200 border rounded-lg p-2 text-sm outline-none" /></td>
                  <td className="px-2 text-center">
                    <button onClick={() => removeItem(index)} className="text-slate-300 hover:text-red-500 transition-colors p-1">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 條款與備註 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-3">
          <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">📝</span> 服務說明
          </h2>
          <textarea 
            value={data.serviceDescription} 
            onChange={e => updateField('serviceDescription', e.target.value)} 
            className="w-full h-40 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-500 resize-none"
            placeholder="請輸入服務相關說明..."
          />
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-3">
          <h2 className="text-lg font-bold text-indigo-900 flex items-center gap-2 border-b pb-2">
            <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">⚠️</span> 備註事項
          </h2>
          <textarea 
            value={data.notes} 
            onChange={e => updateField('notes', e.target.value)} 
            className="w-full h-40 border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-500 resize-none"
            placeholder="請輸入備註事項..."
          />
        </div>
      </section>

      {/* 內部使用：拍攝人員與成本分析 */}
      <section className="bg-orange-50 p-6 rounded-2xl shadow-sm border-2 border-orange-200 space-y-4">
        <div className="flex justify-between items-center border-b border-orange-200 pb-3 flex-wrap gap-2">
          <h2 className="text-lg font-bold text-orange-900 flex items-center gap-2">
            <span className="p-1.5 bg-orange-200 rounded-lg text-orange-800">💰</span> 內部成本與人員配置 (不列印)
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setShowStaffModal(true)} className="bg-orange-100 text-orange-700 px-4 py-2 rounded-xl hover:bg-orange-200 transition font-bold shadow-sm text-xs border border-orange-300">
               + 建立新人員檔案
            </button>
            <button onClick={addCostItem} className="bg-orange-600 text-white px-4 py-2 rounded-xl hover:bg-orange-700 transition font-bold shadow-md text-xs">
              + 新增人員成本
            </button>
          </div>
        </div>
        
        {/* 利潤分析儀表板 */}
        <div className="grid grid-cols-3 gap-4 mb-4">
           <div className="bg-white p-3 rounded-xl border border-orange-100 text-center">
              <p className="text-xs text-slate-400 font-bold uppercase">本案營收 (含稅)</p>
              <p className="text-xl font-black text-indigo-600">${revenueTotal.toLocaleString()}</p>
           </div>
           <div className="bg-white p-3 rounded-xl border border-orange-100 text-center">
              <p className="text-xs text-slate-400 font-bold uppercase">總發案成本</p>
              <p className="text-xl font-black text-red-500">-${totalCost.toLocaleString()}</p>
           </div>
           <div className={`bg-white p-3 rounded-xl border border-orange-100 text-center ${estimatedProfit > 0 ? 'text-green-600' : 'text-red-600'}`}>
              <p className="text-xs text-slate-400 font-bold uppercase">預估利潤 ({profitMargin}%)</p>
              <p className="text-xl font-black">${estimatedProfit.toLocaleString()}</p>
           </div>
        </div>

        <div className="overflow-x-auto bg-white rounded-xl border border-orange-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-orange-100 text-orange-800 text-left">
                <th className="p-3 w-40">拍攝人員名稱</th>
                <th className="p-3">工作內容</th>
                <th className="p-3 w-32">發案金額</th>
                <th className="p-3 w-32">付款方式</th>
                <th className="p-3 w-24 text-center">已付款</th>
                <th className="p-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-50">
              {(data.internalCosts || []).map((item, index) => (
                <tr key={item.id} className="hover:bg-orange-50/50">
                  <td className="p-2">
                     <div className="relative">
                        <input 
                           type="text" 
                           value={item.name} 
                           onChange={e => updateCostItem(index, 'name', e.target.value)} 
                           className="w-full border-b border-orange-200 py-1 outline-none focus:border-orange-500 bg-transparent list-staff"
                           placeholder="姓名" 
                           list={`staff-list-${index}`}
                        />
                        <datalist id={`staff-list-${index}`}>
                           {staffList.map(s => <option key={s.id} value={s.name} />)}
                        </datalist>
                     </div>
                  </td>
                  <td className="p-2">
                    <input type="text" value={item.job} onChange={e => updateCostItem(index, 'job', e.target.value)} className="w-full border-b border-orange-200 py-1 outline-none focus:border-orange-500 bg-transparent" placeholder="如：平面攝影、動態錄影" />
                  </td>
                  <td className="p-2">
                    <input type="number" value={item.amount} onChange={e => updateCostItem(index, 'amount', parseFloat(e.target.value) || 0)} className="w-full border-b border-orange-200 py-1 outline-none focus:border-orange-500 bg-transparent font-mono" />
                  </td>
                  <td className="p-2">
                    <select value={item.paymentMethod} onChange={e => updateCostItem(index, 'paymentMethod', e.target.value)} className="w-full border-none py-1 bg-transparent outline-none cursor-pointer">
                      <option value="現金">現金</option>
                      <option value="轉帳">轉帳</option>
                      <option value="電子支付">電子支付</option>
                      <option value="其它">其它</option>
                    </select>
                  </td>
                  <td className="p-2 text-center">
                    <input type="checkbox" checked={item.isPaid} onChange={e => updateCostItem(index, 'isPaid', e.target.checked)} className="w-5 h-5 accent-green-600 cursor-pointer" />
                  </td>
                  <td className="p-2 text-center">
                    <button onClick={() => removeCostItem(index)} className="text-orange-300 hover:text-red-500 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </td>
                </tr>
              ))}
              {(data.internalCosts || []).length === 0 && (
                 <tr>
                    <td colSpan={6} className="p-4 text-center text-orange-400 italic text-xs">
                       尚未新增內部人員成本，請點擊上方按鈕新增。
                    </td>
                 </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 底部按鈕 */}
      <div className="flex justify-between items-center bg-indigo-900 p-6 rounded-2xl shadow-xl text-white">
        <div>
          <p className="text-xs text-indigo-300 font-bold uppercase tracking-widest">目前狀態</p>
          <h3 className="text-xl font-bold">報價單編輯中</h3>
        </div>
        <button 
          onClick={onSave}
          disabled={isSaving}
          className="bg-white text-indigo-900 px-10 py-4 rounded-xl font-black shadow-lg hover:bg-indigo-50 transition transform active:scale-95 disabled:opacity-50 flex items-center gap-2"
        >
          {isSaving ? '⏳ 同步中' : '💾 儲存並同步至雲端'}
        </button>
      </div>
    </div>
  );
};
