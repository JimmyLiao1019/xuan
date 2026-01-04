
import React from 'react';
import { QuoteData } from '../types';

interface Props {
  data: QuoteData;
}

export const QuotePreview: React.FC<Props> = ({ data }) => {
  const subtotal = data.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const taxAmount = Math.round(subtotal * data.taxRate);
  const totalAmount = subtotal + taxAmount;
  const deposit = Math.round(totalAmount * data.depositPercent);
  const balance = totalAmount - deposit;

  const formatCurrency = (val: number) => `$${val.toLocaleString()}`;

  return (
    <div id="quote-preview" className="bg-white w-[210mm] min-h-[297mm] mx-auto p-10 shadow-2xl border relative overflow-hidden text-[#333] box-border leading-normal">
      {/* Header */}
      <div className="mb-6 flex justify-between items-end border-b-2 border-indigo-900 pb-4">
        <div className="flex items-center">
           {/* Logo Replacement: 使用 Google Drive 直接連結，並加入 crossOrigin 屬性以支援截圖下載 */}
           <img 
             src="https://drive.google.com/uc?export=view&id=1okm0gPfeTw8tZCZ_xlphC0_6ja3hHGI8" 
             alt="炫冉影像工作室" 
             crossOrigin="anonymous"
             className="h-24 object-contain max-w-[300px]"
             onError={(e) => {
               const target = e.target as HTMLImageElement;
               target.style.display = 'none';
               // Fallback text if logo is missing (只在開發時顯示提示)
               const span = document.createElement('span');
               span.innerHTML = '<span class="text-2xl font-bold text-indigo-900">炫冉影像工作室</span>';
               target.parentNode?.insertBefore(span, target);
             }}
           />
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-gray-600">報 價 單 明 細</h2>
          <p className="text-sm text-gray-400">Date: {data.quoteDate}</p>
        </div>
      </div>

      {/* Info Table */}
      <div className="grid grid-cols-2 border border-gray-300 mb-6 text-sm">
        <div className="p-2 border-r border-b bg-gray-50 font-bold">活動名稱</div>
        <div className="p-2 border-b">{data.activityName}</div>
        
        <div className="p-2 border-r border-b bg-gray-50 font-bold">公司名稱</div>
        <div className="p-2 border-b flex justify-between">
          <span className="font-medium">{data.companyName}</span>
          <span className="text-gray-400 font-normal">No: {data.quoteId}</span>
        </div>

        <div className="p-2 border-r border-b bg-gray-50 font-bold">公司地址</div>
        <div className="p-2 border-b">{data.companyAddress || '---'}</div>

        <div className="p-2 border-r border-b bg-gray-50 font-bold">執行資訊</div>
        <div className="p-2 border-b flex justify-between">
          <span>📅 拍攝：{data.executionDate || '---'}</span>
          <span>📍 地點：{data.executionLocation || '---'}</span>
        </div>

        <div className="p-2 border-r border-b bg-gray-50 font-bold">拍攝人員</div>
        <div className="p-2 border-b font-bold text-indigo-700">{data.staffName || '---'}</div>

        <div className="p-2 border-r border-b bg-gray-50 font-bold">統一編號 / 電話</div>
        <div className="p-2 border-b flex justify-between">
          <span>{data.taxId || '---'}</span>
          <span>{data.phone}</span>
        </div>

        <div className="p-2 border-r bg-gray-50 font-bold">E-mail / 聯絡人</div>
        <div className="p-2 flex justify-between">
          <span>{data.email}</span>
          <span className="font-medium">{data.contactPerson} ({data.contactPhone})</span>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full border-collapse border border-gray-300 text-sm mb-6 shadow-sm">
        <thead>
          <tr className="bg-indigo-900 text-white">
            <th className="border p-2 w-10">#</th>
            <th className="border p-2 w-28">商品代號</th>
            <th className="border p-2">服務項目名稱</th>
            <th className="border p-2 w-16">規格</th>
            <th className="border p-2 w-24 text-right">單價</th>
            <th className="border p-2 w-12">數量</th>
            <th className="border p-2 w-24 text-right">金額</th>
            <th className="border p-2">備註</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((item, idx) => (
            <tr key={item.id}>
              <td className="border p-2 text-center text-gray-400">{idx + 1}</td>
              <td className="border p-2 font-mono text-xs">{item.code}</td>
              <td className="border p-2 font-medium">{item.name}</td>
              <td className="border p-2 text-center">{item.spec}</td>
              <td className="border p-2 text-right">{formatCurrency(item.unitPrice)}</td>
              <td className="border p-2 text-center">{item.quantity}</td>
              <td className="border p-2 text-right font-medium">{formatCurrency(item.unitPrice * item.quantity)}</td>
              <td className="border p-2 text-xs text-gray-500">{item.note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Financial Summary */}
      <div className="flex justify-end mb-8">
        <div className="w-1/2 grid grid-cols-2 border border-gray-300 text-sm">
          <div className="p-2 border-r border-b bg-gray-50 font-bold">小計(未稅)</div>
          <div className="p-2 border-b text-right">{formatCurrency(subtotal)}</div>
          
          <div className="p-2 border-r border-b bg-gray-50 font-bold">營業稅額 ({data.taxRate * 100}%)</div>
          <div className="p-2 border-b text-right">{formatCurrency(taxAmount)}</div>
          
          <div className="p-2 border-r bg-indigo-50 font-bold text-indigo-900">總計金額 (含稅)</div>
          <div className="p-2 text-right font-bold text-xl text-indigo-700">{formatCurrency(totalAmount)}</div>
        </div>
      </div>

      <div className="text-center mb-8 border-y border-gray-100 py-4">
        <p className="text-2xl font-bold tracking-[0.5em] text-gray-700">感 謝 惠 顧</p>
        <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest">Thank you for your business</p>
      </div>

      {/* Payment and Terms */}
      <div className="border border-gray-300 text-xs mb-6 rounded shadow-sm overflow-hidden">
        <div className="flex border-b">
          <div className="w-20 bg-gray-700 text-white p-2 border-r font-bold flex items-center justify-center">付款條件</div>
          <div className="flex-1 flex divide-x">
            <div className="flex-1 p-2 flex justify-between">
              <span>訂金支付 ({data.depositPercent * 100}%)</span>
              <span className="font-bold text-indigo-700">{formatCurrency(deposit)}</span>
            </div>
            <div className="flex-1 p-2 flex justify-between bg-indigo-50/30">
              <span>剩餘尾款 ({Math.round((1 - data.depositPercent) * 100)}%)</span>
              <span className="font-bold text-gray-700">{formatCurrency(balance)}</span>
            </div>
          </div>
        </div>
        <div className="flex bg-gray-50/50">
          <div className="w-20 bg-gray-200 p-2 border-r font-bold flex items-center justify-center">匯款帳號</div>
          <div className="flex-1 grid grid-cols-3 divide-x text-center items-center">
            <div className="p-2">{data.bankName}</div>
            <div className="p-2 font-mono font-bold text-indigo-900">{data.bankAccount}</div>
            <div className="p-2 font-bold">{data.accountName}</div>
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-gray-400 mb-6 italic text-wrap">※ 請於拍攝活動結束後 14 個工作天內支付剩餘款項，謝謝您的配合。</p>

      {/* Details Blocks */}
      <div className="grid grid-cols-1 border border-gray-300 text-[11px] leading-relaxed rounded overflow-hidden">
        <div className="flex border-b">
          <div className="w-20 bg-indigo-900 text-white p-2 font-bold text-center flex flex-col justify-center">
            <div>服務項目</div>
            <div>說 明</div>
          </div>
          <div className="flex-1 p-3 bg-white whitespace-pre-wrap text-gray-600 font-medium">{data.serviceDescription}</div>
        </div>
        <div className="flex">
          <div className="w-20 bg-gray-200 p-2 font-bold text-center flex flex-col justify-center border-r text-gray-700">
            備註事項
          </div>
          <div className="flex-1 p-3 bg-white whitespace-pre-wrap text-gray-500">{data.notes}</div>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="mt-8 flex justify-between items-end">
        <div className="text-[10px] text-gray-500 font-medium leading-relaxed">
          <p>炫冉影像工作室 Xuanimage Studio</p>
          <p>統一編號 / 38726138</p>
          <p>802高雄市苓雅區中正二路89號6樓之6</p>
        </div>
        <div className="text-xs text-gray-500 border-t border-gray-200 pt-2 w-1/2">
          客戶確認簽章 (請簽名後回傳)：
          <div className="h-12 border-b border-gray-300 mt-4 relative">
            <span className="absolute bottom-1 right-0 text-[10px] text-gray-300">Date: ____ / ____ / ____</span>
          </div>
        </div>
      </div>

      {/* Chop / Stamp Placeholder */}
      <div className="absolute bottom-12 right-12 opacity-40 pointer-events-none select-none">
        <div className="w-32 h-32 border-4 border-indigo-700 rounded-full flex flex-col items-center justify-center text-indigo-700 font-bold p-2 rotate-12">
          <div className="text-[10px] text-center border-b border-indigo-700 w-full mb-1">炫冉影像工作室</div>
          <div className="text-[8px] mb-1">影像事業部</div>
          <div className="text-xl tracking-tighter">38726138</div>
          <div className="text-[10px] text-center border-t border-indigo-700 w-full mt-1">專用章</div>
        </div>
      </div>
    </div>
  );
};
