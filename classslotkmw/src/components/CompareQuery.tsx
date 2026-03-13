import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../DataContext';
import { Users, UserMinus, Calendar, UserCheck, X, Save, CheckCircle2 } from 'lucide-react';

export default function CompareQuery({ isAdmin, adminPassword }: { isAdmin?: boolean, adminPassword?: string }) {
  const { data, addSubstitutionRecord } = useData();
  const { days: DAYS, periods: PERIODS, teachers: TEACHERS, schedule: SCHEDULE } = data;

  // --- Comparison State ---
  const [compareDay, setCompareDay] = useState(DAYS[0] || '');
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>([]);

  // --- Substitution State ---
  const [absentTeacherId, setAbsentTeacherId] = useState('');
  const [absentDay, setAbsentDay] = useState(DAYS[0] || '');
  const [selectedSubstitutes, setSelectedSubstitutes] = useState<Record<number, string>>({});
  const [substitutionDate, setSubstitutionDate] = useState(new Date().toISOString().split('T')[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!DAYS.includes(compareDay) && DAYS.length > 0) {
      setCompareDay(DAYS[0]);
    }
  }, [DAYS, compareDay]);

  const toggleTeacher = (teacherId: string) => {
    if (selectedTeachers.includes(teacherId)) {
      setSelectedTeachers(prev => prev.filter(id => id !== teacherId));
    } else {
      if (selectedTeachers.length >= 5) {
        alert('最多只能選擇 5 位老師進行比較');
        return;
      }
      setSelectedTeachers(prev => [...prev, teacherId]);
    }
  };

  useEffect(() => {
    if (!DAYS.includes(absentDay) && DAYS.length > 0) {
      setAbsentDay(DAYS[0]);
    }
  }, [DAYS, absentDay]);

  useEffect(() => {
    setSelectedSubstitutes({});
    setSaveSuccess({});
  }, [absentTeacherId, absentDay]);

  const absentLessons = useMemo(() => {
    if (!absentTeacherId || !absentDay) return [];
    return SCHEDULE.filter(s => s.teacherId === absentTeacherId && s.day === absentDay).sort((a, b) => a.period - b.period);
  }, [absentTeacherId, absentDay, SCHEDULE]);

  const substituteSuggestions = useMemo(() => {
    const suggestions = new Map<number, { id: string, name: string, teachesClass: boolean, swappableClasses: any[], freePeriodsCount: number }[]>();
    if (!absentTeacherId || !absentDay) return suggestions;

    // Pre-calculate free periods for all teachers on the absent day
    const teacherFreePeriodsCount = new Map<string, number>();
    TEACHERS.forEach(t => {
      const busyPeriods = SCHEDULE.filter(s => s.teacherId === t.id && s.day === absentDay).length;
      teacherFreePeriodsCount.set(t.id, PERIODS.length - busyPeriods);
    });

    absentLessons.forEach(lesson => {
      const busyTeacherIds = new Set(
        SCHEDULE.filter(s => s.day === absentDay && s.period === lesson.period).map(s => s.teacherId)
      );
      
      const teachersOfClass = new Set(
        SCHEDULE.filter(s => s.classId === lesson.classId).map(s => s.teacherId)
      );

      const freeTeachers = TEACHERS
        .filter(t => !busyTeacherIds.has(t.id) && t.id !== absentTeacherId)
        .map(t => {
          const teachesClass = teachersOfClass.has(t.id);
          let swappableClasses: any[] = [];
          
          if (teachesClass) {
            const substituteClasses = SCHEDULE.filter(s => s.teacherId === t.id && s.classId === lesson.classId && s.day !== absentDay);
            swappableClasses = substituteClasses.filter(subClass => {
              const absentTeacherBusy = SCHEDULE.some(s => s.teacherId === absentTeacherId && s.day === subClass.day && s.period === subClass.period);
              return !absentTeacherBusy;
            });
          }

          return {
            ...t,
            teachesClass,
            swappableClasses,
            freePeriodsCount: teacherFreePeriodsCount.get(t.id) || 0
          };
        })
        .sort((a, b) => {
          // 1. Prioritize teachers who teach the class
          if (a.teachesClass && !b.teachesClass) return -1;
          if (!a.teachesClass && b.teachesClass) return 1;
          
          // 2. Prioritize teachers with more free periods on that day
          if (a.freePeriodsCount !== b.freePeriodsCount) {
            return b.freePeriodsCount - a.freePeriodsCount;
          }
          
          // 3. Alphabetical order as fallback
          return a.name.localeCompare(b.name);
        });

      suggestions.set(lesson.period, freeTeachers);
    });
    return suggestions;
  }, [absentLessons, absentDay, absentTeacherId, SCHEDULE, TEACHERS, PERIODS]);

  const getSwappableClasses = (substituteId: string, classId: string) => {
    // Find all classes taught by substituteId to classId
    const substituteClasses = SCHEDULE.filter(s => s.teacherId === substituteId && s.classId === classId && s.day !== absentDay);
    
    // Filter those where absentTeacher is free
    const swappable = substituteClasses.filter(subClass => {
      const absentTeacherBusy = SCHEDULE.some(s => s.teacherId === absentTeacherId && s.day === subClass.day && s.period === subClass.period);
      return !absentTeacherBusy;
    });

    return swappable;
  };

  const handleRecordSubstitution = async (period: number) => {
    const subId = selectedSubstitutes[period];
    if (!subId || !absentTeacherId || !substitutionDate) return;

    const lesson = absentLessons.find(l => l.period === period);
    if (!lesson) return;

    setIsSaving(true);
    try {
      await addSubstitutionRecord({
        date: substitutionDate,
        day: absentDay,
        period: period,
        absentTeacherId: absentTeacherId,
        substituteTeacherId: subId,
        classId: lesson.classId,
        subject: lesson.subject
      }, adminPassword);
      
      setSaveSuccess(prev => ({ ...prev, [period]: true }));
      setTimeout(() => {
        setSaveSuccess(prev => ({ ...prev, [period]: false }));
      }, 3000);
    } catch (e) {
      alert('儲存紀錄失敗');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Comparison */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-indigo-100 p-2 rounded-xl">
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          老師空堂比較 (最多5位)
        </h2>
        
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-600">Day:</span>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  onClick={() => setCompareDay(day)}
                  className={`px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200 ${
                    compareDay === day 
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                      : 'bg-slate-50 text-slate-600 border border-slate-200/60 hover:bg-slate-100'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mb-6">
          {selectedTeachers.map(id => {
            const t = TEACHERS.find(t => t.id === id);
            return (
              <div key={id} className="flex items-center gap-2 bg-indigo-50 text-indigo-800 px-4 py-2 rounded-xl font-bold border border-indigo-200 shadow-sm">
                {t?.name}
                <button onClick={() => toggleTeacher(id)} className="hover:bg-indigo-200 p-1 rounded-full transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
          
          {selectedTeachers.length < 5 && (
            <select 
              className="bg-white border-2 border-slate-200 text-slate-600 px-4 py-2 rounded-xl font-bold shadow-sm focus:outline-none focus:border-indigo-500 appearance-none cursor-pointer pr-10 relative hover:bg-slate-50 transition-colors"
              value=""
              onChange={(e) => {
                if (e.target.value) toggleTeacher(e.target.value);
              }}
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: `right 0.75rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em` }}
            >
              <option value="">+ 加入老師 ({selectedTeachers.length}/5)</option>
              {TEACHERS.filter(t => !selectedTeachers.includes(t.id)).map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          )}
        </div>

        {selectedTeachers.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar rounded-2xl border border-slate-200/60">
            <table className="w-full min-w-[600px] border-collapse bg-white">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border-b border-slate-200 p-4 text-left text-sm font-bold text-slate-500 uppercase tracking-wider w-24">節次</th>
                  {selectedTeachers.map(id => (
                    <th key={id} className="border-b border-slate-200 p-4 text-center text-sm font-bold text-slate-700 uppercase tracking-wider">
                      {TEACHERS.find(t => t.id === id)?.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERIODS.map(period => (
                  <tr key={period} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 text-sm font-bold text-slate-500 bg-slate-50/30">
                      第 {period} 節
                    </td>
                    {selectedTeachers.map(teacherId => {
                      const lesson = SCHEDULE.find(s => s.day === compareDay && s.period === period && s.teacherId === teacherId);
                      return (
                        <td key={teacherId} className="p-3 text-center">
                          {lesson ? (
                            <div className="inline-flex flex-col items-center justify-center bg-slate-100 text-slate-700 px-4 py-2 rounded-xl border border-slate-200 min-w-[90px]">
                              <span className="font-bold text-slate-800">{lesson.classId}</span>
                              <span className="text-xs font-semibold text-slate-500 mt-1">{lesson.subject}</span>
                            </div>
                          ) : (
                            <span className="inline-block bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-sm font-bold border border-emerald-200 shadow-sm">
                              空堂
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-400 font-medium bg-slate-50 rounded-2xl border border-slate-200/60 border-dashed">
            請選擇至少一位老師進行比較
          </div>
        )}
      </div>

      {/* Section 2: Substitution */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-rose-100 p-2 rounded-xl">
            <UserMinus className="w-5 h-5 text-rose-600" />
          </div>
          請假代課建議
        </h2>

        <div className="flex flex-col lg:flex-row gap-6 mb-8 bg-slate-50 p-5 rounded-2xl border border-slate-100">
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-500 mb-2">請假老師</label>
            <select 
              className="w-full bg-white border-2 border-slate-200 text-slate-700 p-3 rounded-xl font-bold shadow-sm focus:outline-none focus:border-rose-500 appearance-none cursor-pointer pr-10 relative transition-colors"
              value={absentTeacherId}
              onChange={(e) => setAbsentTeacherId(e.target.value)}
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: `right 1rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em` }}
            >
              <option value="">請選擇老師...</option>
              {TEACHERS.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-bold text-slate-500 mb-2">請假 Day</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  onClick={() => setAbsentDay(day)}
                  className={`flex-1 min-w-[60px] py-3 rounded-xl font-bold text-sm transition-all duration-200 ${
                    absentDay === day 
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-200' 
                      : 'bg-white text-slate-600 border-2 border-slate-200 hover:border-rose-300'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
          {isAdmin && (
            <div className="flex-1">
              <label className="block text-sm font-bold text-slate-500 mb-2">代課日期</label>
              <input 
                type="date"
                value={substitutionDate}
                onChange={e => setSubstitutionDate(e.target.value)}
                className="w-full bg-white border-2 border-slate-200 text-slate-700 p-3 rounded-xl font-bold shadow-sm focus:outline-none focus:border-rose-500 transition-colors"
              />
            </div>
          )}
        </div>

        {absentTeacherId ? (
          <div className="space-y-4">
            <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-slate-400" />
              Day {absentDay} 需代課堂 ({absentLessons.length} 節)
            </h3>
            
            {absentLessons.length > 0 ? (
              absentLessons.map(lesson => (
                <div key={lesson.period} className="bg-white border-2 border-slate-100 rounded-2xl p-5 shadow-sm hover:border-rose-200 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-rose-100 text-rose-700 font-bold px-4 py-2 rounded-xl">
                        第 {lesson.period} 節
                      </div>
                      <div className="font-bold text-slate-700 text-xl">
                        {lesson.classId} <span className="text-slate-300 mx-2">|</span> <span className="text-rose-600">{lesson.subject}</span>
                      </div>
                    </div>
                    {isAdmin && selectedSubstitutes[lesson.period] && (
                      <button
                        onClick={() => handleRecordSubstitution(lesson.period)}
                        disabled={isSaving || saveSuccess[lesson.period]}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${
                          saveSuccess[lesson.period]
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            : 'bg-sky-600 text-white hover:bg-sky-700 shadow-md shadow-sky-100'
                        }`}
                      >
                        {saveSuccess[lesson.period] ? (
                          <>
                            <CheckCircle2 className="w-5 h-5" />
                            已儲存紀錄
                          </>
                        ) : (
                          <>
                            <Save className="w-5 h-5" />
                            確認代課並紀錄
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/60">
                    <h4 className="text-sm font-bold text-slate-500 mb-3 flex items-center gap-2">
                      <UserCheck className="w-4 h-4" /> 建議代課老師 ({substituteSuggestions.get(lesson.period)?.length || 0} 位空堂)
                    </h4>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap gap-2">
                        {substituteSuggestions.get(lesson.period)?.map(t => {
                          const isSelected = selectedSubstitutes[lesson.period] === t.id;
                          return (
                            <button 
                              key={t.id} 
                              onClick={() => setSelectedSubstitutes(prev => ({
                                ...prev,
                                [lesson.period]: isSelected ? '' : t.id
                              }))}
                              className={`border px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm transition-colors ${
                                isSelected
                                  ? 'bg-rose-600 border-rose-600 text-white shadow-md'
                                  : t.teachesClass 
                                    ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100' 
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {t.name} <span className={`text-xs ml-1 ${isSelected ? 'opacity-90 text-rose-100' : 'opacity-80'}`}>({t.freePeriodsCount}節空堂{t.teachesClass ? '，有教授該班' : ''}{t.swappableClasses.length > 0 ? `，${t.swappableClasses.length}節可交換` : ''})</span>
                            </button>
                          );
                        })}
                        {substituteSuggestions.get(lesson.period)?.length === 0 && (
                          <span className="text-slate-400 text-sm font-medium">此節無空堂老師</span>
                        )}
                      </div>
                      
                      {selectedSubstitutes[lesson.period] && (
                        <div className="mt-2 bg-white border border-rose-100 rounded-xl p-4 shadow-sm">
                          <h5 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-rose-500" />
                            可與 {TEACHERS.find(t => t.id === selectedSubstitutes[lesson.period])?.name} 交換的課堂 (同班級)
                          </h5>
                          {(() => {
                            const swappable = getSwappableClasses(selectedSubstitutes[lesson.period], lesson.classId);
                            if (swappable.length === 0) {
                              return <div className="text-sm text-slate-500 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">沒有可交換的課堂</div>;
                            }
                            return (
                              <div className="flex flex-wrap gap-2">
                                {swappable.map(swap => (
                                  <div key={`${swap.day}-${swap.period}`} className="bg-rose-50 border border-rose-200 text-rose-800 px-3 py-2 rounded-lg text-sm font-bold flex flex-col items-center">
                                    <span>Day {swap.day}</span>
                                    <span className="text-rose-600">第 {swap.period} 節</span>
                                    <span className="text-xs text-rose-500 mt-1">{swap.subject}</span>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 text-slate-500 font-medium bg-slate-50 rounded-2xl border border-slate-200/60 border-dashed">
                該名老師在 Day {absentDay} 沒有課堂，無需代課。
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-10 text-slate-400 font-medium bg-slate-50 rounded-2xl border border-slate-200/60 border-dashed">
            請先選擇請假老師以查看代課建議
          </div>
        )}
      </div>
    </div>
  );
}
