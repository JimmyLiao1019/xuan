import React, { useState } from 'react';
import SubjectsManagement from './SubjectsManagement';
import ScorersManagement from './ScorersManagement';
import CriteriaManagement from './CriteriaManagement';
import ScoresOverview from './ScoresOverview';
import ExportPreview from './ExportPreview';
import * as store from '../store';
import { LogoutIcon } from './icons/LogoutIcon';
import { StarIcon } from './icons/StarIcon';
import { UserIcon } from './icons/UserIcon';
import { ClipboardListIcon } from './icons/ClipboardListIcon';
import { ChartBarIcon } from './icons/ChartBarIcon';
import { DocumentArrowDownIcon } from './icons/DocumentArrowDownIcon';
import { ExclamationTriangleIcon } from './icons/ExclamationTriangleIcon';

type Tab = 'scores' | 'subjects' | 'scorers' | 'criteria';

interface AdminDashboardProps {
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<Tab>('scores');
  const [showExport, setShowExport] = useState(false);

  const handleReset = async () => {
    if (window.confirm('您確定要重置所有評分資料嗎？此操作會將所有分數歸零，並清除所有備註、歷史紀錄和送出狀態。此操作無法復原。')) {
      try {
        await store.resetAllScores();
        alert('所有評分資料已成功重置！畫面將會自動更新。');
      } catch (error) {
        console.error("Failed to reset scores:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        alert(`重置分數時發生錯誤。\n\n詳細資訊: ${errorMessage}`);
      }
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'scores': return <ScoresOverview />;
      case 'subjects': return <SubjectsManagement />;
      case 'scorers': return <ScorersManagement />;
      case 'criteria': return <CriteriaManagement />;
      default: return null;
    }
  };

  const tabs: { id: Tab; name: string; icon: React.ElementType }[] = [
    { id: 'scores', name: '分數總覽', icon: ChartBarIcon },
    { id: 'subjects', name: '評分對象', icon: StarIcon },
    { id: 'scorers', name: '評分人員', icon: UserIcon },
    { id: 'criteria', name: '評分項目', icon: ClipboardListIcon },
  ];

  return (
    <>
      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 flex-shrink-0">
          <div className="bg-gray-800/50 backdrop-blur-sm p-4 rounded-2xl shadow-2xl border border-gray-700 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-white mb-4 px-2">管理選單</h2>
            <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-auto lg:w-full flex-shrink-0 flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    activeTab === tab.id
                      ? 'bg-amber-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                  }`}
                >
                  <tab.icon className="h-5 w-5" />
                  <span className="flex-1 text-left">{tab.name}</span>
                </button>
              ))}
            </nav>
            <div className="mt-6 pt-4 border-t border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 px-2">系統操作</h2>
              <div className="flex flex-row lg:flex-col gap-2">
                <button
                  onClick={() => setShowExport(true)}
                  className="w-auto lg:w-full flex-shrink-0 flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-300 bg-gray-700/50 hover:bg-amber-600/80 hover:text-white transition-colors duration-200"
                >
                  <DocumentArrowDownIcon className="h-5 w-5" />
                  <span className="flex-1 text-left">匯出報表</span>
                </button>
                <button
                  onClick={handleReset}
                  className="w-auto lg:w-full flex-shrink-0 flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-300 bg-gray-700/50 hover:bg-red-500/80 hover:text-white transition-colors duration-200"
                >
                  <ExclamationTriangleIcon className="h-5 w-5" />
                  <span className="flex-1 text-left">重置分數</span>
                </button>
                <button
                  onClick={onLogout}
                  className="w-auto lg:w-full flex-shrink-0 flex items-center gap-3 px-3 py-2 mt-0 lg:mt-4 rounded-lg text-sm font-medium text-gray-300 hover:bg-red-500/80 hover:text-white transition-colors duration-200"
                >
                  <LogoutIcon className="h-5 w-5" />
                  <span className="flex-1 text-left">登出</span>
                </button>
              </div>
            </div>
          </div>
        </aside>
        <div className="flex-1">
          <div className="bg-gray-800/50 backdrop-blur-sm p-4 sm:p-6 lg:p-8 rounded-2xl shadow-2xl border border-gray-700 min-h-[60vh]">
            {renderTabContent()}
          </div>
        </div>
      </div>
      {showExport && <ExportPreview onClose={() => setShowExport(false)} />}
    </>
  );
};

export default AdminDashboard;