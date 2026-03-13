import React, { useMemo, useState } from 'react';
import { useData } from '../DataContext';
import { FileText, Download, Trash2, Search, ArrowUpDown } from 'lucide-react';

export default function SubstitutionStats({ adminPassword }: { adminPassword?: string }) {
  const { data, deleteSubstitutionRecord } = useData();
  const { teachers: TEACHERS, substitutionRecords: RECORDS = [] } = data;

  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // --- Statistics ---
  const stats = useMemo(() => {
    const teacherStats = new Map<string, { substituteCount: number; absentCount: number }>();
    
    TEACHERS.forEach(t => {
      teacherStats.set(t.id, { substituteCount: 0, absentCount: 0 });
    });

    RECORDS.forEach(r => {
      const sub = teacherStats.get(r.substituteTeacherId);
      if (sub) sub.substituteCount++;
      
      const abs = teacherStats.get(r.absentTeacherId);
      if (abs) abs.absentCount++;
    });

    return Array.from(teacherStats.entries()).map(([id, s]) => ({
      id,
      name: TEACHERS.find(t => t.id === id)?.name || id,
      ...s
    }));
  }, [TEACHERS, RECORDS]);

  // --- Filtered Records ---
  const filteredRecords = useMemo(() => {
    let result = [...RECORDS].sort((a, b) => b.timestamp - a.timestamp);
    
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(r => {
        const subName = TEACHERS.find(t => t.id === r.substituteTeacherId)?.name || '';
        const absName = TEACHERS.find(t => t.id === r.absentTeacherId)?.name || '';
        return subName.toLowerCase().includes(lowerSearch) || 
               absName.toLowerCase().includes(lowerSearch) ||
               r.classId.toLowerCase().includes(lowerSearch) ||
               r.subject.toLowerCase().includes(lowerSearch);
      });
    }

    if (sortConfig) {
      result.sort((a, b) => {
        let aValue: any = (a as any)[sortConfig.key];
        let bValue: any = (b as any)[sortConfig.key];
        
        if (sortConfig.key === 'substituteName') {
          aValue = TEACHERS.find(t => t.id === a.substituteTeacherId)?.name || '';
          bValue = TEACHERS.find(t => t.id === b.substituteTeacherId)?.name || '';
        } else if (sortConfig.key === 'absentName') {
          aValue = TEACHERS.find(t => t.id === a.absentTeacherId)?.name || '';
          bValue = TEACHERS.find(t => t.id === b.absentTeacherId)?.name || '';
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [RECORDS, searchTerm, TEACHERS, sortConfig]);

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const exportToCSV = () => {
    const headers = ['日期', 'Day', '節次', '請假老師', '代課老師', '班別', '科目'];
    const rows = RECORDS.map(r => [
      r.date,
      r.day,
      `第 ${r.period} 節`,
      TEACHERS.find(t => t.id === r.absentTeacherId)?.name || r.absentTeacherId,
      TEACHERS.find(t => t.id === r.substituteTeacherId)?.name || r.substituteTeacherId,
      r.classId,
      r.subject
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `代課紀錄_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('確定要刪除此紀錄嗎？')) {
      try {
        await deleteSubstitutionRecord(id, adminPassword);
      } catch (e) {
        alert('刪除失敗');
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 flex flex-col justify-center items-center">
          <span className="text-slate-500 text-sm font-bold mb-1">總代課次數</span>
          <span className="text-4xl font-black text-sky-600">{RECORDS.length}</span>
        </div>
        {/* Top Substitutes */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60 col-span-1 md:col-span-1 lg:col-span-3">
          <h3 className="text-sm font-bold text-slate-500 mb-4 uppercase tracking-wider">老師代課統計</h3>
          <div className="flex flex-wrap gap-4">
            {stats.sort((a, b) => b.substituteCount - a.substituteCount).slice(0, 8).map(s => (
              <div key={s.id} className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 flex items-center gap-3">
                <span className="font-bold text-slate-700">{s.name}</span>
                <div className="flex gap-2">
                  <span className="bg-sky-100 text-sky-700 text-xs font-black px-2 py-0.5 rounded-md" title="代課次數">代: {s.substituteCount}</span>
                  <span className="bg-rose-100 text-rose-700 text-xs font-black px-2 py-0.5 rounded-md" title="被代次數">被: {s.absentCount}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Records Table */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
            <div className="bg-sky-100 p-2 rounded-xl">
              <FileText className="w-5 h-5 text-sky-600" />
            </div>
            詳細代課紀錄
          </h2>
          <div className="flex gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text"
                placeholder="搜尋老師、班別..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-sky-500 transition-colors"
              />
            </div>
            <button 
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors shadow-md shadow-emerald-100"
            >
              <Download className="w-4 h-4" />
              匯出 Excel
            </button>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar rounded-2xl border border-slate-200/60">
          <table className="w-full min-w-[800px] border-collapse bg-white">
            <thead>
              <tr className="bg-slate-50">
                <th onClick={() => handleSort('date')} className="cursor-pointer hover:bg-slate-100 border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <div className="flex items-center gap-1">日期 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Day</th>
                <th className="border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">節次</th>
                <th onClick={() => handleSort('absentName')} className="cursor-pointer hover:bg-slate-100 border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <div className="flex items-center gap-1">請假老師 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th onClick={() => handleSort('substituteName')} className="cursor-pointer hover:bg-slate-100 border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <div className="flex items-center gap-1">代課老師 <ArrowUpDown className="w-3 h-3" /></div>
                </th>
                <th className="border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">班別</th>
                <th className="border-b border-slate-200 p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">科目</th>
                <th className="border-b border-slate-200 p-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider w-16">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map(r => (
                <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-sm font-medium text-slate-600">{r.date}</td>
                  <td className="p-4 text-sm font-bold text-sky-600">{r.day}</td>
                  <td className="p-4 text-sm font-bold text-slate-700">第 {r.period} 節</td>
                  <td className="p-4 text-sm font-bold text-rose-600">
                    {TEACHERS.find(t => t.id === r.absentTeacherId)?.name || r.absentTeacherId}
                  </td>
                  <td className="p-4 text-sm font-bold text-emerald-600">
                    {TEACHERS.find(t => t.id === r.substituteTeacherId)?.name || r.substituteTeacherId}
                  </td>
                  <td className="p-4 text-sm font-bold text-slate-700">{r.classId}</td>
                  <td className="p-4 text-sm text-slate-500">{r.subject}</td>
                  <td className="p-4 text-center">
                    <button 
                      onClick={() => handleDelete(r.id)}
                      className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                      title="刪除紀錄"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400 font-medium">
                    沒有找到相關紀錄
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
