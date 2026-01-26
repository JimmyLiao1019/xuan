import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Overview from './components/Overview';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import { EyeIcon } from './components/icons/EyeIcon';
import { PencilIcon } from './components/icons/PencilIcon';
import { CogIcon } from './components/icons/CogIcon';

type View = 'overview' | 'login' | 'dashboard' | 'adminLogin' | 'adminDashboard';

const App: React.FC = () => {
  const [view, setView] = useState<View>('overview');
  const [loggedInScorerId, setLoggedInScorerId] = useState<string | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [overviewKey, setOverviewKey] = useState(Date.now());

  useEffect(() => {
    const scorerId = localStorage.getItem('ryla_scorer_id');
    const adminAuth = localStorage.getItem('ryla_admin_auth');
    if (scorerId) {
      setLoggedInScorerId(scorerId);
      setView('dashboard');
    } else if (adminAuth) {
      setIsAdminLoggedIn(true);
      setView('adminDashboard');
    }
  }, []);

  const handleScorerLoginSuccess = (scorerId: string) => {
    localStorage.setItem('ryla_scorer_id', scorerId);
    setLoggedInScorerId(scorerId);
    setView('dashboard');
  };

  const handleAdminLoginSuccess = () => {
    localStorage.setItem('ryla_admin_auth', 'true');
    setIsAdminLoggedIn(true);
    setView('adminDashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('ryla_scorer_id');
    localStorage.removeItem('ryla_admin_auth');
    setLoggedInScorerId(null);
    setIsAdminLoggedIn(false);
    setOverviewKey(Date.now()); // Force remount of Overview to get fresh data
    setView('overview');
  };

  const renderView = () => {
    switch (view) {
      case 'login':
        return <Login onLoginSuccess={handleScorerLoginSuccess} />;
      case 'dashboard':
        return loggedInScorerId ? <Dashboard onLogout={handleLogout} loggedInScorerId={loggedInScorerId} /> : <Login onLoginSuccess={handleScorerLoginSuccess} />;
      case 'adminLogin':
        return <AdminLogin onAdminLoginSuccess={handleAdminLoginSuccess} />;
      case 'adminDashboard':
        return isAdminLoggedIn ? <AdminDashboard onLogout={handleLogout} /> : <AdminLogin onAdminLoginSuccess={handleAdminLoginSuccess} />;
      case 'overview':
      default:
        return <Overview key={overviewKey} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <header className="bg-gray-800/50 backdrop-blur-sm shadow-lg sticky top-0 z-50">
        <nav className="container mx-auto px-2 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-16 flex-wrap gap-y-2 py-2">
            <div className="flex items-center gap-2 sm:gap-3">
              <h1 className="text-xl font-bold text-amber-400 whitespace-nowrap">TFRYE評分系統2026</h1>
            </div>
            <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
              <button
                onClick={() => { setOverviewKey(Date.now()); setView('overview'); }}
                className={`flex items-center px-2 sm:px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${view === 'overview' ? 'bg-amber-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
              >
                <EyeIcon className="h-5 w-5 sm:mr-1" />
                <span className="hidden sm:inline">總覽</span>
              </button>
              <button
                onClick={() => setView(loggedInScorerId ? 'dashboard' : 'login')}
                className={`flex items-center px-2 sm:px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${view === 'dashboard' || view === 'login' ? 'bg-amber-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
              >
                <PencilIcon className="h-5 w-5 sm:mr-1" />
                <span className="hidden sm:inline">評分登入</span>
              </button>
              <button
                onClick={() => setView(isAdminLoggedIn ? 'adminDashboard' : 'adminLogin')}
                className={`flex items-center px-2 sm:px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${view === 'adminDashboard' || view === 'adminLogin' ? 'bg-amber-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'}`}
              >
                <CogIcon className="h-5 w-5 sm:mr-1" />
                <span className="hidden sm:inline">系統管理</span>
              </button>
            </div>
          </div>
        </nav>
      </header>
      
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        {renderView()}
      </main>

      <footer className="text-center p-4 text-gray-500 text-sm mt-8">
        <p>技術提供：炫冉影像</p>
      </footer>
    </div>
  );
};

export default App;