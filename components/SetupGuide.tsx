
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
  
  // --- 1. 寫入試算表標題 ---
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      '時間戳記', '報價單號', '活動名稱', '公司名稱', '執行日期', '執行地點', 
      '總金額(含稅)', '聯絡人', '報價日期', '報價有效期限', '拍攝執行日期', 
      '拍攝地點', '拍攝人員', '服務項目', '本案營收(含稅)', '總發案成本', 
      '預估利潤(毛利率)', '完整資料備份(JSON)'
    ]);
  }
  
  // --- 2. 計算財務數據 ---
  var subtotal = data.items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  var tax = Math.round(subtotal * data.taxRate);
  var totalAmount = subtotal + tax;
  
  var totalCost = 0;
  if (data.internalCosts && Array.isArray(data.internalCosts)) {
    totalCost = data.internalCosts.reduce((sum, item) => sum + (item.amount || 0), 0);
  }

  var profit = totalAmount - totalCost;
  var margin = totalAmount > 0 ? ((profit / totalAmount) * 100).toFixed(1) : '0.0';
  var profitDisplay = profit + " (" + margin + "%)";

  var servicesStr = data.items.map(function(item) {
    return item.name + (item.quantity > 1 ? " x" + item.quantity : "");
  }).join('、');

  // --- 3. 寫入資料列 ---
  sheet.appendRow([
    new Date(), data.quoteId, data.activityName, data.companyName, data.executionDate, 
    data.executionLocation, totalAmount, data.contactPerson, data.quoteDate, 
    data.expiryDate, data.executionDate, data.executionLocation, data.staffName, 
    servicesStr, totalAmount, totalCost, profitDisplay, JSON.stringify(data)
  ]);

  // --- 4. 同步至 Google 日曆 (新功能) ---
  // 只有當「執行日期」有填寫時才執行
  if (data.executionDate) {
    try {
      var cal = CalendarApp.getDefaultCalendar(); // 取得您的預設日曆
      var eventDate = new Date(data.executionDate);
      var eventTitle = "📷 [拍攝] " + data.activityName + " - " + data.companyName;
      var eventDesc = "單號: " + data.quoteId + "\\n" +
                      "地點: " + data.executionLocation + "\\n" +
                      "人員: " + data.staffName + "\\n" +
                      "聯絡: " + data.contactPerson + " (" + data.contactPhone + ")\\n" +
                      "備註: " + data.notes;
      
      // 簡單防呆：檢查當天是否已有完全相同標題的活動，避免重複建立
      var events = cal.getEventsForDay(eventDate);
      var eventExists = false;
      for (var i = 0; i < events.length; i++) {
        if (events[i].getTitle() === eventTitle) {
          eventExists = true;
          break;
        }
      }

      if (!eventExists) {
        cal.createAllDayEvent(eventTitle, eventDate, {
          location: data.executionLocation,
          description: eventDesc
        });
      }
    } catch (err) {
      // 若日曆權限未開或發生錯誤，不中斷試算表儲存，僅在後台紀錄錯誤
      console.log("Calendar Error: " + err);
    }
  }
  
  return ContentService.createTextOutput(JSON.stringify({result: 'success'}))
    .setMimeType(ContentService.MimeType.JSON);
}
  `.trim();

  return (
    <div className="bg-white rounded-xl shadow-lg p-8 max-w-4xl mx-auto space-y-8">
      <div className="border-b pb-4">
        <h2 className="text-2xl font-bold text-indigo-900">同步設定指南 (含日曆同步)</h2>
        <p className="text-gray-500 mt-2">按照以下步驟，讓報價單資料同時寫入 Google 試算表與 Google 日曆。</p>
      </div>

      <div className="space-y-6 text-sm">
        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">1</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">複製新的程式碼</h3>
            <p className="text-gray-600">此程式碼已新增 <span className="text-orange-600 font-bold">Google 日曆同步功能</span>。請複製下方內容：</p>
            <div className="relative group">
              <pre className="mt-4 p-4 bg-gray-900 text-gray-100 rounded-lg text-xs overflow-x-auto font-mono custom-scrollbar max-h-96">
                {gasCode}
              </pre>
              <button 
                onClick={() => { navigator.clipboard.writeText(gasCode); alert('程式碼已複製！'); }}
                className="absolute top-2 right-2 bg-indigo-500 text-white px-2 py-1 rounded text-[10px] opacity-0 group-hover:opacity-100 transition"
              >
                複製程式碼
              </button>
            </div>
          </div>
        </section>

        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold">2</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg">更新 Apps Script 專案</h3>
            <ul className="list-disc ml-5 text-gray-600 mt-2 space-y-1">
              <li>回到您的 Google 試算表，點選「擴充功能」&gt;「Apps Script」。</li>
              <li>將編輯器中舊的程式碼全部刪除，貼上剛剛複製的新代碼。</li>
              <li>按下儲存 (磁碟片圖示)。</li>
            </ul>
          </div>
        </section>

        <section className="flex space-x-4">
          <div className="flex-shrink-0 w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center font-bold">3</div>
          <div className="flex-1">
            <h3 className="font-bold text-lg text-red-600">重新授權與部署 (關鍵步驟)</h3>
            <p className="text-gray-600 mb-2">因為新增了日曆功能，Google 需要您重新授權權限。</p>
            <ol className="list-decimal ml-5 text-gray-700 space-y-2 font-medium">
              <li>點選右上角的藍色按鈕 <strong>「部署」 (Deploy)</strong>。</li>
              <li>選擇 <strong>「管理部署」 (Manage deployments)</strong>。</li>
              <li>點選上方角落的 <strong>「編輯」 (鉛筆圖示)</strong>。</li>
              <li>在「版本」的下拉選單中，務必選擇 <strong>「建立新版本」 (New version)</strong>。</li>
              <li>點擊下方 <strong>「部署」 (Deploy)</strong> 按鈕。</li>
              <li>系統會跳出視窗要求授權 (Authorize access)，請點選並允許存取 <strong>Google Calendar</strong>。</li>
            </ol>
            <p className="text-xs text-orange-500 mt-2">※ 若未執行「建立新版本」，新程式碼將不會生效。</p>
          </div>
        </section>

        <section className="mt-10 p-6 bg-indigo-50 border-2 border-indigo-200 rounded-xl">
          <label className="block text-indigo-900 font-bold mb-2">應用程式 URL (通常無需變更)</label>
          <input 
            type="text" 
            value={gasUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            className="w-full p-3 border-2 border-indigo-300 rounded-lg shadow-sm focus:border-indigo-600 outline-none font-mono text-xs"
            placeholder="https://script.google.com/macros/s/.../exec"
          />
          <p className="text-xs text-indigo-500 mt-2 italic">※ 只要 URL 格式正確且已完成上述部署步驟，日曆同步就會自動生效。</p>
        </section>
      </div>
    </div>
  );
};
