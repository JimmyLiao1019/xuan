import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Scorer } from '../types';
import ScoringInterface from './ScoringInterface';
import { LogoutIcon } from './icons/LogoutIcon';
import PersonalRanking from './PersonalRanking';
import { ExclamationTriangleIcon } from './icons/ExclamationTriangleIcon';

interface DashboardProps {
  onLogout: () => void;
  loggedInScorerId: string;
}

const Dashboard: React.FC<DashboardProps> = ({ onLogout, loggedInScorerId }) => {
  const [scorer, setScorer] = useState<Scorer | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
      const fetchScorer = async () => {
          const currentScorer = await store.getScorerById(loggedInScorerId);
          setScorer(currentScorer || null);
      };
      fetchScorer();
  }, [loggedInScorerId]);


  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!newPassword || !confirmPassword) {
      setMessage({ type: 'error', text: '密碼欄位不可為空。' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: '新密碼與確認密碼不相符。' });
      return;
    }

    try {
        await store.updateScorerPassword(loggedInScorerId, newPassword);
        setMessage({ type: 'success', text: '密碼已成功更新！此區塊將在下次登入時隱藏。' });
        setNewPassword('');
        setConfirmPassword('');
    } catch(error) {
        console.error("Failed to update password:", error);
        setMessage({ type: 'error', text: '密碼更新失敗，請稍後再試。' });
    } finally {
        setTimeout(() => setMessage(null), 5000);
    }
  };


  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-8">
        
        {scorer && (scorer.password === 'tfrye2026' || !scorer.password) && (
          <div className="bg-gray-800/50 p-6 rounded-2xl shadow-2xl border border-amber-500/50">
            <h3 className="text-xl font-bold text-white mb-4">首次登入，請重設密碼</h3>
            <div className="flex items-start gap-3 bg-yellow-900/50 border border-yellow-700/50 text-yellow-300 text-sm p-3 rounded-lg mb-4">
              <ExclamationTriangleIcon className="h-5 w-5 mt-0.5 flex-shrink-0"/>
              <p>密碼僅有一次修改機會，請妥善保管。若遺失密碼，請聯繫系統管理員協助處理。</p>
            </div>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="text-sm font-bold text-gray-400 tracking-wide">新密碼</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2 mt-2 text-base text-gray-100 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-gray-400 tracking-wide">確認新密碼</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2 mt-2 text-base text-gray-100 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              {message && (
                <p className={`text-sm text-center ${message.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                  {message.text}
                </p>
              )}
              <button
                type="submit"
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
              >
                確認更改
              </button>
            </form>
          </div>
        )}

        <div>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
            <h2 className="text-2xl font-bold text-white">
              歡迎，<span className="text-amber-400">{scorer?.name}</span>
            </h2>
            <button
              onClick={onLogout}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-300 bg-gray-700/50 hover:bg-red-500/80 hover:text-white transition-colors duration-200"
            >
              <LogoutIcon className="h-5 w-5" />
              <span>登出</span>
            </button>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm p-4 sm:p-6 lg:p-8 rounded-2xl shadow-2xl border border-gray-700">
            <ScoringInterface loggedInScorerId={loggedInScorerId} />
          </div>
        </div>

      </div>

      <aside className="lg:col-span-1">
        <div className="sticky top-24">
          <PersonalRanking loggedInScorerId={loggedInScorerId} />
        </div>
      </aside>
    </div>
  );
};

export default Dashboard;