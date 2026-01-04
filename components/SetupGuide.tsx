
import React from 'react';

interface Props {
  gasUrl: string;
  onUrlChange: (url: string) => void;
}

export const SetupGuide: React.FC<Props> = ({ gasUrl, onUrlChange }) => {
  const gasCode = `
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('報價紀錄') || ss.insertSheet('報價紀錄');
  
  // 1. 如果是空表，先寫入標題 (依照您的需求順序)
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '時間戳記', 
      '報價單號', 
      '活動名稱', 
      '公司名稱', 
      '執行日期', 
      '執行地點', 
      '總金額(含稅)', 
      '聯絡人', 
      '報價日期', 
      '報價有效期限', 
      '拍攝執行日期', 
      '拍攝地點',
      '拍攝人員',  
      '服務項目', 
      '本案營收(含稅)', 
      '總發案成本', 
      '預估利潤(毛利率)',
      '完整資料備份(JSON)'
    ]);
  }
  
  // 2. 計算營收 (Revenue)
  var subtotal = data.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  var tax = Math.round(subtotal * data.taxRate);
  var totalAmount = subtotal + tax;
  
  // 3. 計算成本 (Cost) - 從內部成本清單加總
  var totalCost = 0;
  if (data.internalCosts && Array.isArray(data.internalCosts)) {
    totalCost = data.internalCosts.reduce((sum, item) => sum + (item.amount || 0), 0);
  }

  // 4. 計算利潤與毛利率 (Profit & Margin)
  var profit = totalAmount - totalCost;
  var margin = totalAmount > 0 ? ((profit / totalAmount) * 100).toFixed(1) : '0.0';
  var profitDisplay = profit + " (" + margin + "%)";

  // 5. 整理服務項目名稱 (將陣列轉為字串)
  var servicesStr = data.items.map(function(item) {
    return item.name + (item.quantity > 1 ? " x" + item.quantity : "");
  }).join('、');

  // 6. 寫入資料列
  sheet.appendRow([
    new Date(),                 // 時間戳記
    data.quoteId,               // 報價單號
    data.activityName,          // 活動名稱
    data.companyName,           // 公司名稱
    data.executionDate,         // 執行日期
    data.executionLocation,     // 執行地點
    totalAmount,                // 總金額(含稅)
    data.contactPerson,         // 聯絡人
    data.quoteDate,             // 報價日期
    data.expiryDate,            // 報價有效期限
    data.executionDate,         // 拍攝執行日期 (同執行日期)
    data.executionLocation,     // 拍攝地點 (同執行地點)
    data.staffName,             // 拍攝人員
    servicesStr,                // 服務項目摘要
    totalAmount,                // 本案營收(含稅)
    totalCost,                  // 總發案成本
    profitDisplay,              // 預估利潤(毛利率)
    JSON.stringify(data)        // 完整資料備份
  ]);
  
  return ContentService.createTextOutput(JSON.stringify({result: 'success'}))
    .setMimeType(ContentService.MimeType.JSON);
}
  `.trim();

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 max-w-4xl mx-auto space-y-8">
      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold text-indigo-900">同步設定指南 (新手專區)</h2>
        <p className="text-gray-500 mt-2">按照以下 4 個簡單步驟，即可讓報價單與 Google 試算表連動。</p>
      </div>

      <div className="space-y-6 text-sm">
        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">1</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">建立試算表</h3>
            <p className="text-gray-600">前往 <a href="https://sheets.new" target="_blank" className="text-indigo-600 underline">Google 試算表</a> 建立一個新的檔案。</p>
          </div>
        </section>

        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">2</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">開啟 Apps Script 編輯器</h3>
            <p className="text-gray-600">在試算表上方選單點選 <strong>「擴充功能」</strong> &gt; <strong>「Apps Script」</strong>。</p>
          </div>
        </section>

        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">3</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">貼上同步程式碼</h3>
            <p className="text-gray-600">刪除原本編輯器中的內容，並貼上下方的程式碼後存檔：</p>
            <div className="relative group">
              <pre className="mt-4 p-4 bg-gray-900 text-gray-100 rounded-lg text-xs overflow-x-auto font-mono">
                {gasCode}
              </pre>
              <button 
                onClick={() => { navigator.clipboard.writeText(gasCode); alert('程式碼已複製！'); }}
                className="absolute top-2 right-2 bg-indigo-500 text-white px-2 py-1 rounded text-[10px] opacity-0 group-hover:opacity-100 transition"
              >
                複製程式碼
              </button>
            </div>
            <p className="text-xs text-orange-500 mt-2">※ 此程式碼已包含：成本計算、利潤分析、服務項目彙整功能。</p>
          </div>
        </section>

        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">4</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg text-red-600">重要的「部署」步驟</h3>
            <ul className="list-disc ml-5 text-gray-600 mt-2 space-y-2">
              <li>點選右上角 <strong>「部署」</strong> &gt; <strong>「新增部署」</strong>。</li>
              <li>選取類型為 <strong>「網頁應用程式」</strong>。</li>
              <li>「誰可以存取」請務必選擇 <strong className="text-indigo-600">「任何人 (Anyone)」</strong>。</li>
              <li>第一次部署會需要授權存取試算表，請按提示完成驗證。</li>
              <li>完成後複製產出的 <strong>「網頁應用程式 URL」</strong>。</li>
            </ul>
          </div>
        </section>

        <section className="mt-10 p-6 bg-indigo-50 border-2 border-indigo-200 rounded-xl">
          <label className="block text-indigo-900 font-bold mb-2">最後一步：在此貼上您的應用程式 URL</label>
          <input 
            type="text" 
            value={gasUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            className="w-full p-3 border-2 border-indigo-300 rounded-lg shadow-sm focus:border-indigo-600 outline-none font-mono text-xs"
            placeholder="https://script.google.com/macros/s/.../exec"
          />
          <p className="text-xs text-indigo-500 mt-2 italic">※ 設定完成後，回到「資料輸入」或「預覽列印」點選同步按鈕即可保存資料。</p>
        </section>
      </div>
    </div>
  );
};
