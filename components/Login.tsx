
import React, { useState, useEffect } from 'react';
import * as store from '../store';
import type { Scorer } from '../types';

interface LoginProps {
  onLoginSuccess: (scorerId: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [scorers, setScorers] = useState<Scorer[]>([]);
  const [selectedScorerId, setSelectedScorerId] = useState<string>('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = store.onScorersChange(loadedScorers => {
      setScorers(loadedScorers);
      if (loadedScorers.length > 0 && !selectedScorerId) {
        setSelectedScorerId(loadedScorers[0].id);
      }
      setIsLoading(false);
    });
    
    return () => unsubscribe();
  }, [selectedScorerId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedScorerId) {
        setError('請選擇一位評分人員。');
        return;
    }
    try {
        const scorer = await store.getScorerById(selectedScorerId);
        if (scorer && password === (scorer.password || 'tfrye2026')) {
            onLoginSuccess(selectedScorerId);
        } else {
            setError('密碼錯誤或評分人員不存在');
        }
    } catch (e) {
        console.error("Login failed:", e);
        setError("登入時發生錯誤。");
    }
  };

  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-full max-w-md p-8 space-y-8 bg-gray-800 rounded-xl shadow-2xl">
        <h2 className="text-3xl font-bold text-center text-white">評分人員登入</h2>
        {isLoading ? (
            <div className="text-center text-gray-400">載入中...</div>
        ) : (
            <form className="space-y-6" onSubmit={handleLogin}>
            <div>
                <label className="text-sm font-bold text-gray-400 tracking-wide">請選擇您的身份</label>
                <select
                value={selectedScorerId}
                onChange={(e) => setSelectedScorerId(e.target.value)}
                className="w-full px-4 py-2 mt-2 text-base text-gray-100 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                {scorers.map(scorer => (
                    <option key={scorer.id} value={scorer.id}>{scorer.name}</option>
                ))}
                </select>
            </div>
            <div>
                <label className="text-sm font-bold text-gray-400 tracking-wide">密碼</label>
                <input
                className="w-full px-4 py-2 mt-2 text-base text-gray-100 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                />
            </div>
            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
            <div>
                <button
                type="submit"
                className="w-full flex justify-center bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-orange-500"
                >
                登入
                </button>
            </div>
            </form>
        )}
      </div>
    </div>
  );
};

export default Login;