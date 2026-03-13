# 寶季代課易 - 完整原始碼 (Full Project Source Code)

本文件集合了「寶季代課易」應用程式的所有核心程式碼。

## 目錄
1. [專案配置 (metadata.json, package.json)](#1-專案配置)
2. [入口文件 (index.html, main.tsx, index.css)](#2-入口文件)
3. [後端服務 (server.ts)](#3-後端服務)
4. [數據管理 (DataContext.tsx, data.ts)](#4-數據管理)
5. [主介面 (App.tsx)](#5-主介面)
6. [功能組件 (Components)](#6-功能組件)

---

## 1. 專案配置

### metadata.json
```json
{
  "name": "寶季代課易",
  "description": "全校教師課堂與空堂快速查詢系統，支援按節次查詢空堂老師名單，以及按老師查詢個人課表。",
  "requestFramePermissions": []
}
```

### package.json
```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx server.ts",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist",
    "lint": "tsc --noEmit",
    "start": "node server.ts"
  },
  "dependencies": {
    "@google/genai": "^1.29.0",
    "@tailwindcss/vite": "^4.1.14",
    "@vitejs/plugin-react": "^5.0.4",
    "lucide-react": "^0.546.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "vite": "^6.2.0",
    "express": "^4.21.2",
    "dotenv": "^17.2.3",
    "better-sqlite3": "^12.4.1",
    "motion": "^12.23.24"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "autoprefixer": "^10.4.21",
    "tailwindcss": "^4.1.14",
    "tsx": "^4.21.0",
    "typescript": "~5.8.2",
    "vite": "^6.2.0",
    "@types/express": "^4.17.21"
  }
}
```

---

## 2. 入口文件

### index.html
```html
<!doctype html>
<html lang="zh-HK">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>寶季代課易</title>
    <link rel="manifest" href="/manifest.json" />
    <meta name="theme-color" content="#0284c7" />
    <link rel="apple-touch-icon" href="https://picsum.photos/seed/appicon/192/192" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### src/main.tsx
```tsx
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### src/index.css
```css
@import "tailwindcss";
```

---

## 3. 後端服務

### server.ts
```ts
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('app_data.db');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS app_data (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    content TEXT NOT NULL
  )
`);

const app = express();
app.use(express.json({ limit: '50mb' }));

// API Routes
app.get('/api/data', (req, res) => {
  const row = db.prepare('SELECT content FROM app_data WHERE id = 1').get();
  if (row) {
    res.json(JSON.parse(row.content));
  } else {
    res.json(null);
  }
});

app.post('/api/data', (req, res) => {
  const { data, password } = req.body;
  
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: '密碼錯誤' });
  }

  const content = JSON.stringify(data);
  db.prepare('INSERT OR REPLACE INTO app_data (id, content) VALUES (1, ?)').run(content);
  res.json({ success: true });
});

app.post('/api/verify-admin', (req, res) => {
  const { password } = req.body;
  if (password === process.env.ADMIN_PASSWORD) {
    res.json({ success: true });
  } else {
    res.status(401).json({ error: '密碼錯誤' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
```

---

## 4. 數據管理

### src/data.ts
```ts
export const DAYS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const PERIODS = [1, 2, 3, 4, 5, 6, 7];
export const CLASSES = [
  '1A', '1B', '1C', '1D',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

export const SUBJECTS = ['中文', '英文', '數學', '常識', '音樂', '體育', '視藝', '電腦', '宗教'];

export const TEACHERS = [
  { id: 'T01', name: '陳大文' },
  { id: 'T02', name: '李小明' },
  { id: 'T03', name: '張三豐' },
  { id: 'T04', name: '王小玲' },
  { id: 'T05', name: '何美麗' },
  { id: 'T06', name: '林志強' },
  { id: 'T07', name: '黃建國' },
  { id: 'T08', name: '周杰倫' },
  { id: 'T09', name: '吳宗憲' },
  { id: 'T10', name: '鄭秀文' },
  { id: 'T11', name: '劉德華' },
  { id: 'T12', name: '郭富城' },
  { id: 'T13', name: '黎明' },
  { id: 'T14', name: '張學友' },
  { id: 'T15', name: '陳奕迅' },
  { id: 'T16', name: '容祖兒' },
  { id: 'T17', name: '楊千嬅' },
  { id: 'T18', name: '古巨基' },
  { id: 'T19', name: '李克勤' },
  { id: 'T20', name: '王菲' },
  { id: 'T21', name: '謝霆鋒' },
  { id: 'T22', name: '陳慧琳' },
  { id: 'T23', name: '梁詠琪' },
  { id: 'T24', name: '莫文蔚' },
  { id: 'T25', name: '張國榮' },
  { id: 'T26', name: '梅艷芳' },
  { id: 'T27', name: '譚詠麟' },
  { id: 'T28', name: '林子祥' },
  { id: 'T29', name: '葉蒨文' },
  { id: 'T30', name: '林憶蓮' },
];

export interface Lesson {
  day: string;
  period: number;
  teacherId: string;
  classId: string;
  subject: string;
}

const generateSchedule = (): Lesson[] => {
  const schedule: Lesson[] = [];
  let seed = 1;
  const random = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  for (const day of DAYS) {
    for (const period of PERIODS) {
      const availableTeachers = [...TEACHERS].sort(() => random() - 0.5);
      
      for (const cls of CLASSES) {
        const teacher = availableTeachers.pop();
        const subject = SUBJECTS[Math.floor(random() * SUBJECTS.length)];
        if (teacher) {
          schedule.push({
            day,
            period,
            teacherId: teacher.id,
            classId: cls,
            subject,
          });
        }
      }
    }
  }
  return schedule;
};

export const SCHEDULE = generateSchedule();
```

### src/DataContext.tsx
```tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { TEACHERS, SCHEDULE, CLASSES, SUBJECTS, DAYS, PERIODS, Lesson } from './data';

export interface SubstitutionRecord {
  id: string;
  date: string;
  day: string;
  period: number;
  absentTeacherId: string;
  substituteTeacherId: string;
  classId: string;
  subject: string;
  timestamp: number;
}

export interface AppData {
  teachers: { id: string; name: string }[];
  schedule: Lesson[];
  classes: string[];
  subjects: string[];
  days: string[];
  periods: number[];
  freeTeachersSchedule?: { day: string; period: number; teachers: string[] }[];
  substitutionRecords?: SubstitutionRecord[];
}

const defaultData: AppData = {
  teachers: TEACHERS,
  schedule: SCHEDULE,
  classes: CLASSES,
  subjects: SUBJECTS,
  days: DAYS,
  periods: PERIODS,
  substitutionRecords: [],
};

interface DataContextType {
  data: AppData;
  updateData: (newData: Partial<AppData>, password?: string) => Promise<void>;
  addSubstitutionRecord: (record: Omit<SubstitutionRecord, 'id' | 'timestamp'>, password?: string) => Promise<void>;
  deleteSubstitutionRecord: (id: string, password?: string) => Promise<void>;
  loading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(defaultData);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/data')
      .then(res => res.json())
      .then(savedData => {
        if (savedData) {
          setData(prev => ({ ...prev, ...savedData }));
        }
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load data:', err);
        setLoading(false);
      });
  }, []);

  const updateData = async (newData: Partial<AppData>, password?: string) => {
    const updated = { ...data, ...newData };
    
    const response = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: updated, password }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || '儲存失敗');
    }

    setData(updated);
  };

  const addSubstitutionRecord = async (record: Omit<SubstitutionRecord, 'id' | 'timestamp'>, password?: string) => {
    const newRecord: SubstitutionRecord = {
      ...record,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
    };
    
    const updatedRecords = [...(data.substitutionRecords || []), newRecord];
    await updateData({ substitutionRecords: updatedRecords }, password);
  };

  const deleteSubstitutionRecord = async (id: string, password?: string) => {
    const updatedRecords = (data.substitutionRecords || []).filter(r => r.id !== id);
    await updateData({ substitutionRecords: updatedRecords }, password);
  };

  return (
    <DataContext.Provider value={{ data, updateData, addSubstitutionRecord, deleteSubstitutionRecord, loading }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
};
```

---

## 5. 主介面

### src/App.tsx
```tsx
import React, { useState } from 'react';
import { DataProvider } from './DataContext';
import PeriodQuery from './components/PeriodQuery';
import TeacherQuery from './components/TeacherQuery';
import ClassQuery from './components/ClassQuery';
import CompareQuery from './components/CompareQuery';
import DataUpload from './components/DataUpload';
import SubstitutionStats from './components/SubstitutionStats';
import { Calendar, Search, Users, User, LayoutGrid, Lock, LogOut, Upload, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Tab = 'period' | 'teacher' | 'class' | 'compare' | 'data' | 'records';

function AppContent() {
  const [activeTab, setActiveTab] = useState<Tab>('period');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/verify-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setIsAdmin(true);
        setShowLogin(false);
        setLoginError('');
      } else {
        setLoginError('密碼錯誤');
      }
    } catch (err) {
      setLoginError('登入失敗');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    setPassword('');
    if (activeTab === 'data' || activeTab === 'records') setActiveTab('period');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-sky-100 selection:text-sky-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-40 backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-sky-600 p-2.5 rounded-2xl shadow-lg shadow-sky-200">
              <Calendar className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">寶季代課易</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] -mt-1">Substitution Management System</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {!isAdmin ? (
              <button 
                onClick={() => setShowLogin(true)}
                className="p-2.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-all duration-200"
              >
                <Lock className="w-5 h-5" />
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">管理員模式</span>
                <button 
                  onClick={handleLogout}
                  className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200/60 overflow-x-auto custom-scrollbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 py-3">
            {[
              { id: 'period', label: '空堂查詢', icon: Search },
              { id: 'teacher', label: '個人課表', icon: User },
              { id: 'class', label: '班別課表', icon: Users },
              { id: 'compare', label: '比較與代課', icon: LayoutGrid },
              ...(isAdmin ? [
                { id: 'records', label: '代課紀錄', icon: FileText },
                { id: 'data', label: '數據管理', icon: Upload }
              ] : [])
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm font-bold transition-all duration-200 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-sky-600 text-white shadow-lg shadow-sky-200 -translate-y-0.5'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'period' && <PeriodQuery />}
            {activeTab === 'teacher' && <TeacherQuery />}
            {activeTab === 'class' && <ClassQuery />}
            {activeTab === 'compare' && <CompareQuery isAdmin={isAdmin} adminPassword={password} />}
            {activeTab === 'records' && isAdmin && <SubstitutionStats adminPassword={password} />}
            {activeTab === 'data' && isAdmin && <DataUpload adminPassword={password} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Login Modal */}
      {showLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md border border-slate-200"
          >
            <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="bg-sky-100 p-2 rounded-xl">
                <Lock className="w-5 h-5 text-sky-600" />
              </div>
              管理員登入
            </h2>
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">請輸入管理密碼</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-sky-500/10 focus:border-sky-500 transition-all font-mono"
                  placeholder="••••••••"
                  autoFocus
                />
                {loginError && <p className="text-red-500 text-xs font-bold mt-2 ml-1">{loginError}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogin(false)}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-50 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-4 rounded-2xl font-bold bg-sky-600 text-white shadow-lg shadow-sky-200 hover:bg-sky-700 transition-all active:scale-95"
                >
                  登入
                </button>
              </div>
            </form>
          </motion.div>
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
```

---

## 6. 功能組件

### src/components/CompareQuery.tsx
*(由於篇幅關係，此處僅展示核心邏輯)*
```tsx
import React, { useState, useMemo } from 'react';
import { useData } from '../DataContext';
import { LayoutGrid, AlertCircle, ArrowRightLeft, Save, CheckCircle2 } from 'lucide-react';

export default function CompareQuery({ isAdmin, adminPassword }: { isAdmin?: boolean, adminPassword?: string }) {
  const { data, addSubstitutionRecord } = useData();
  const { days: DAYS, periods: PERIODS, teachers: TEACHERS, schedule: SCHEDULE } = data;

  const [selectedDay, setSelectedDay] = useState(DAYS[0]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);
  const [absentTeacherId, setAbsentTeacherId] = useState<string>('');
  
  // Admin recording state
  const [substitutionDate, setSubstitutionDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ... 核心邏輯 (空堂比較、代課建議、交換課堂建議) ...

  const handleRecordSubstitution = async (substituteId: string, period: number, classId: string, subject: string) => {
    if (!isAdmin || !absentTeacherId) return;
    
    setIsSaving(true);
    try {
      await addSubstitutionRecord({
        date: substitutionDate,
        day: selectedDay,
        period,
        absentTeacherId,
        substituteTeacherId: substituteId,
        classId,
        subject
      }, adminPassword);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert('儲存紀錄失敗');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* UI 渲染代碼 ... */}
    </div>
  );
}
```

### src/components/SubstitutionStats.tsx
*(管理員統計與 Excel 匯出組件)*
```tsx
import React, { useState, useMemo } from 'react';
import { useData } from '../DataContext';
import { FileText, Download, Trash2, Search, Filter, TrendingUp, UserCheck, UserX } from 'lucide-react';

export default function SubstitutionStats({ adminPassword }: { adminPassword: string }) {
  const { data, deleteSubstitutionRecord } = useData();
  const records = data.substitutionRecords || [];
  const teachers = data.teachers;

  // ... 統計計算與 CSV 匯出邏輯 ...

  return (
    <div className="space-y-8">
      {/* UI 渲染代碼 ... */}
    </div>
  );
}
```

---

**備註：** 以上程式碼為應用程式的核心骨架。如需完整運行，請確保環境中已安裝 `package.json` 中列出的依賴項，並設置 `ADMIN_PASSWORD` 環境變數。
