/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import PeriodQuery from './components/PeriodQuery';
import TeacherQuery from './components/TeacherQuery';
import ClassQuery from './components/ClassQuery';
import CompareQuery from './components/CompareQuery';
import DataUpload from './components/DataUpload';
import SubstitutionStats from './components/SubstitutionStats';
import { DataProvider, useData } from './DataContext';
import { Clock, CalendarDays, School, Users, Database, Lock, Unlock, Loader2, UserCheck, FileText } from 'lucide-react';

function AppContent() {
  const { isLoading } = useData();
  const [activeTab, setActiveTab] = useState<'period' | 'teacher' | 'class' | 'compare' | 'data' | 'records'>('period');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [loginPassword, setLoginPassword] = useState('');

  const handleLogin = async () => {
    try {
      const res = await fetch('/api/verify-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword.trim() })
      });
      if (res.ok) {
        setIsAdmin(true);
        setShowLogin(false);
        setAdminPassword(loginPassword.trim());
        setLoginPassword('');
      } else {
        alert('密碼錯誤');
      }
    } catch (e) {
      alert('登入失敗，請檢查網絡連線');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-sky-700">
          <Loader2 className="w-12 h-12 animate-spin" />
          <p className="font-bold text-lg">載入數據中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans selection:bg-sky-200 selection:text-sky-900">
      {/* Header */}
      <header className="bg-gradient-to-r from-sky-900 to-sky-800 text-white shadow-lg border-b-4 border-amber-400 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-sm border border-white/20 shadow-inner">
                <School className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                  寶季代課易
                </h1>
                <p className="text-sky-100 text-sm sm:text-base mt-1 font-medium tracking-wide opacity-90">
                  全校教師課堂與空堂快速查詢系統
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                if (isAdmin) {
                  setIsAdmin(false);
                  setAdminPassword('');
                  if (activeTab === 'data' || activeTab === 'records') setActiveTab('period');
                } else {
                  setShowLogin(true);
                }
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors border border-white/10 flex items-center gap-2"
              title={isAdmin ? "登出管理員" : "管理員登入"}
            >
              {isAdmin ? (
                <>
                  <Unlock className="w-5 h-5 text-amber-400" />
                  <span className="text-sm font-bold text-amber-400 hidden sm:inline">管理員已登入</span>
                </>
              ) : (
                <Lock className="w-5 h-5 text-white/70" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl mb-8 max-w-5xl shadow-sm border border-slate-200/60">
          <button
            onClick={() => setActiveTab('period')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'period'
                ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Clock className={`w-4 h-4 ${activeTab === 'period' ? 'text-sky-600' : 'text-slate-400'}`} />
            按節次查詢空堂
          </button>
          <button
            onClick={() => setActiveTab('teacher')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'teacher'
                ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <CalendarDays className={`w-4 h-4 ${activeTab === 'teacher' ? 'text-sky-600' : 'text-slate-400'}`} />
            按老師查詢課表
          </button>
          <button
            onClick={() => setActiveTab('class')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'class'
                ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Users className={`w-4 h-4 ${activeTab === 'class' ? 'text-sky-600' : 'text-slate-400'}`} />
            按班別查詢課表
          </button>
          <button
            onClick={() => setActiveTab('compare')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
              activeTab === 'compare'
                ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <UserCheck className={`w-4 h-4 ${activeTab === 'compare' ? 'text-sky-600' : 'text-slate-400'}`} />
            比較與代課
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setActiveTab('records')}
                className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
                  activeTab === 'records'
                    ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <FileText className={`w-4 h-4 ${activeTab === 'records' ? 'text-sky-600' : 'text-slate-400'}`} />
                代課紀錄
              </button>
              <button
                onClick={() => setActiveTab('data')}
                className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-200 ${
                  activeTab === 'data'
                    ? 'bg-sky-50 text-sky-700 shadow-sm ring-1 ring-sky-200/50'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Database className={`w-4 h-4 ${activeTab === 'data' ? 'text-sky-600' : 'text-slate-400'}`} />
                數據管理
              </button>
            </>
          )}
        </div>

        {/* Tab Content */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
          {activeTab === 'period' && <PeriodQuery />}
          {activeTab === 'teacher' && <TeacherQuery />}
          {activeTab === 'class' && <ClassQuery />}
          {activeTab === 'compare' && <CompareQuery isAdmin={isAdmin} adminPassword={adminPassword} />}
          {activeTab === 'records' && isAdmin && <SubstitutionStats adminPassword={adminPassword} />}
          {activeTab === 'data' && isAdmin && <DataUpload adminPassword={adminPassword} />}
        </div>
      </main>

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3">
              <div className="bg-sky-100 p-2 rounded-xl">
                <Lock className="w-6 h-6 text-sky-600" />
              </div>
              管理員登入
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-500 mb-2">管理員密碼</label>
                <input 
                  type="password" 
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLogin()}
                  className="w-full border-2 border-slate-200 p-3 rounded-xl focus:border-sky-500 focus:ring-0 transition-colors font-medium"
                  placeholder="請輸入密碼"
                  autoFocus
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button 
                  onClick={() => setShowLogin(false)} 
                  className="px-5 py-2.5 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={handleLogin} 
                  className="px-5 py-2.5 bg-sky-600 text-white font-bold rounded-xl hover:bg-sky-700 transition-colors shadow-md shadow-sky-200"
                >
                  登入
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}
