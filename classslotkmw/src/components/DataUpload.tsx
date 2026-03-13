import React, { useState } from 'react';
import { useData } from '../DataContext';
import { Upload, AlertCircle, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { Lesson } from '../data';

export default function DataUpload({ adminPassword }: { adminPassword: string }) {
  const { data, updateData } = useData();
  const [status, setStatus] = useState<{ type: 'idle' | 'success' | 'error' | 'loading', message: string }>({ type: 'idle', message: '' });

  const parseCSV = (content: string) => {
    const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
    
    let headerIndex = -1;
    let delimiter = ',';
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      if (lines[i].includes('班別') && lines[i].includes('Day')) {
        headerIndex = i;
        delimiter = lines[i].includes('\t') ? '\t' : ',';
        break;
      }
    }

    if (headerIndex === -1) {
      throw new Error('找不到標題列 (需包含 班別, Day, 節數, 科目, 老師)');
    }

    const newClasses = new Set<string>();
    const newDays = new Set<string>();
    const newPeriods = new Set<number>();
    const newSubjects = new Set<string>();
    const newTeachersMap = new Map<string, string>();
    const newSchedule: Lesson[] = [];

    let teacherCounter = 1;

    for (let i = headerIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(delimiter).map(c => c.trim());
      if (cols.length < 6) continue;

      const classId = cols[0];
      const day = cols[1];
      const periodStr = cols[2];
      const period = parseInt(periodStr, 10);
      const subject = cols[4];
      
      if (!classId || !day || isNaN(period) || !subject) continue;

      newClasses.add(classId);
      newDays.add(day);
      newPeriods.add(period);
      newSubjects.add(subject);

      // Teachers can be in col 5, 6, etc.
      for (let j = 5; j < cols.length; j++) {
        const teacherName = cols[j];
        if (!teacherName) continue;

        let teacherId = newTeachersMap.get(teacherName);
        if (!teacherId) {
          teacherId = `T${teacherCounter.toString().padStart(3, '0')}`;
          newTeachersMap.set(teacherName, teacherId);
          teacherCounter++;
        }

        newSchedule.push({
          classId,
          day,
          period,
          subject,
          teacherId
        });
      }
    }

    if (newSchedule.length === 0) {
      throw new Error('未能從檔案中讀取任何課堂數據');
    }

    const newTeachers = Array.from(newTeachersMap.entries()).map(([name, id]) => ({ id, name }));

    return {
      classes: Array.from(newClasses).sort(),
      days: Array.from(newDays).sort(),
      periods: Array.from(newPeriods).sort((a, b) => a - b),
      subjects: Array.from(newSubjects).sort(),
      teachers: newTeachers,
      schedule: newSchedule
    };
  };

  const parseFreeTeachersCSV = (content: string) => {
    const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
    
    let headerIndex = -1;
    let delimiter = ',';
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      if (lines[i].includes('Day') && lines[i].includes('節數')) {
        headerIndex = i;
        delimiter = lines[i].includes('\t') ? '\t' : ',';
        break;
      }
    }

    if (headerIndex === -1) {
      throw new Error('找不到標題列 (需包含 Day, 節數, 時間, 空堂教師)');
    }

    const newFreeTeachersSchedule: { day: string; period: number; teachers: string[] }[] = [];

    for (let i = headerIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      const cols = line.split(delimiter).map(c => c.trim());
      if (cols.length < 3) continue;

      const day = cols[0];
      const period = parseInt(cols[1], 10);
      
      if (!day || isNaN(period)) continue;

      const teachers = [];
      for (let j = 3; j < cols.length; j++) {
        if (cols[j]) {
          teachers.push(cols[j]);
        }
      }

      newFreeTeachersSchedule.push({
        day,
        period,
        teachers
      });
    }

    if (newFreeTeachersSchedule.length === 0) {
      throw new Error('未能從檔案中讀取任何空堂數據');
    }

    return newFreeTeachersSchedule;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setStatus({ type: 'loading', message: '正在處理並儲存數據...' });

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        
        if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
          const parsedData = parseCSV(content);
          await updateData(parsedData, adminPassword);
          setStatus({ type: 'success', message: `班別時間總表上載並儲存成功！共載入 ${parsedData.classes.length} 班、${parsedData.teachers.length} 位老師、${parsedData.schedule.length} 節課堂。` });
        } else if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(content);
          if (parsed.teachers && Array.isArray(parsed.teachers) && parsed.schedule && Array.isArray(parsed.schedule)) {
            await updateData({
              teachers: parsed.teachers,
              schedule: parsed.schedule,
              classes: parsed.classes || data.classes,
              subjects: parsed.subjects || data.subjects,
              days: parsed.days || data.days,
              periods: parsed.periods || data.periods,
            }, adminPassword);
            setStatus({ type: 'success', message: 'JSON 數據上載並儲存成功！應用程式已更新。' });
          } else {
            setStatus({ type: 'error', message: 'JSON 格式不正確，必須包含 teachers 和 schedule 陣列。' });
          }
        } else {
           setStatus({ type: 'error', message: '不支援的檔案格式，請上載 CSV 或 JSON 檔案。' });
        }
      } catch (error: any) {
        setStatus({ type: 'error', message: error.message || '無法解析或儲存檔案。請確保檔案格式正確。' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleFreeTeachersUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setStatus({ type: 'loading', message: '正在處理並儲存數據...' });

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
          const parsedData = parseFreeTeachersCSV(content);
          await updateData({ freeTeachersSchedule: parsedData }, adminPassword);
          setStatus({ type: 'success', message: `空堂教師表上載並儲存成功！共載入 ${parsedData.length} 節空堂資訊。` });
        } else {
          setStatus({ type: 'error', message: '不支援的檔案格式，請上載 CSV 檔案。' });
        }
      } catch (error: any) {
        setStatus({ type: 'error', message: error.message || '無法解析或儲存檔案。請確保檔案格式正確。' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const downloadCSVTemplate = () => {
    const header = '寶季學校 2025-2026年度 班別時間總表\n班別,Day,節數,時間,科目,老師,老師2(選填)\n';
    const sampleData = [
      '一信,A,1,8:30-9:05,英文,曉,',
      '一信,A,2,9:05-9:40,英文,曉,',
      '一信,A,3,9:40-10:15,數學,羅,',
      '一信,C,2,9:05-9:40,英協,曉,Dk'
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + header + sampleData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timetable_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadFreeTeachersTemplate = () => {
    const header = 'Day,節數,時間,空堂教師,空堂教師,空堂教師\n';
    const sampleData = [
      'A,1,8:30-9:05,林,雄,祖',
      'A,2,9:05-9:40,瑤,佩,詠'
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + header + sampleData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'free_teachers_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      {status.type !== 'idle' && (
        <div className={`p-4 rounded-xl flex items-start gap-3 animate-in fade-in shadow-sm border ${
          status.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 
          status.type === 'loading' ? 'bg-sky-50 text-sky-800 border-sky-200' :
          'bg-red-50 text-red-800 border-red-200'
        }`}>
          {status.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : status.type === 'loading' ? (
            <Loader2 className="w-5 h-5 text-sky-600 shrink-0 mt-0.5 animate-spin" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          )}
          <p className="text-sm font-bold leading-relaxed">{status.message}</p>
        </div>
      )}

      {/* Section 1: 班別時間總表 */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-sky-100 p-2 rounded-xl">
            <Upload className="w-5 h-5 text-sky-600" />
          </div>
          上載班別時間總表
        </h2>
        
        <div className="space-y-6">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <h3 className="font-bold text-slate-700 mb-3">如何更新數據？</h3>
            <ol className="list-decimal list-inside space-y-2.5 text-sm font-medium text-slate-600">
              <li>點擊「下載 CSV 範本」以獲取當前數據格式。</li>
              <li>使用 Excel 或文字編輯器開啟並修改該 CSV 檔案。</li>
              <li>確保包含標題列：<code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">班別, Day, 節數, 時間, 科目, 老師</code>。</li>
              <li>若該節有兩位老師（如協作教學），可在最後一欄加入第二位老師的名字。</li>
              <li>點擊「選擇檔案並上載」上傳修改後的 CSV 檔案。</li>
            </ol>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={downloadCSVTemplate}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
            >
              <FileText className="w-4 h-4" />
              下載 CSV 範本
            </button>
            
            <label className="flex items-center gap-2 px-5 py-2.5 bg-sky-600 text-white rounded-xl font-bold hover:bg-sky-700 transition-colors cursor-pointer shadow-md shadow-sky-200">
              <Upload className="w-4 h-4" />
              選擇檔案並上載 (CSV)
              <input
                type="file"
                accept=".csv,.txt,.json"
                className="hidden"
                onChange={handleFileUpload}
                disabled={status.type === 'loading'}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Section 2: 空堂教師表 */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-emerald-100 p-2 rounded-xl">
            <Upload className="w-5 h-5 text-emerald-600" />
          </div>
          上載空堂教師表 (可選)
        </h2>
        
        <div className="space-y-6">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <h3 className="font-bold text-slate-700 mb-3">如何更新空堂數據？</h3>
            <p className="text-sm font-medium text-slate-600 mb-3 leading-relaxed">
              系統預設會從「班別時間總表」自動推算空堂老師。若您有獨立的空堂表，可在此上載覆蓋預設推算。
            </p>
            <ol className="list-decimal list-inside space-y-2.5 text-sm font-medium text-slate-600">
              <li>點擊「下載 CSV 範本」以獲取當前數據格式。</li>
              <li>確保包含標題列：<code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-700">Day, 節數, 時間, 空堂教師</code>。</li>
              <li>空堂教師的名字可向右無限延伸。</li>
              <li>點擊「選擇檔案並上載」上傳修改後的 CSV 檔案。</li>
            </ol>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={downloadFreeTeachersTemplate}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
            >
              <FileText className="w-4 h-4" />
              下載 CSV 範本
            </button>
            
            <label className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors cursor-pointer shadow-md shadow-emerald-200">
              <Upload className="w-4 h-4" />
              選擇檔案並上載 (CSV)
              <input
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={handleFreeTeachersUpload}
                disabled={status.type === 'loading'}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

