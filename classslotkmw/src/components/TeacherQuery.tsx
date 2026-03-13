import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../DataContext';
import { Calendar, User } from 'lucide-react';

export default function TeacherQuery() {
  const { data } = useData();
  const { days: DAYS, periods: PERIODS, teachers: TEACHERS, schedule: SCHEDULE } = data;

  const [selectedTeacherId, setSelectedTeacherId] = useState(TEACHERS[0]?.id || '');
  const [mobileSelectedDay, setMobileSelectedDay] = useState(DAYS[0] || '');

  useEffect(() => {
    if (!TEACHERS.find(t => t.id === selectedTeacherId) && TEACHERS.length > 0) {
      setSelectedTeacherId(TEACHERS[0].id);
    }
  }, [TEACHERS, selectedTeacherId]);

  useEffect(() => {
    if (!DAYS.includes(mobileSelectedDay) && DAYS.length > 0) {
      setMobileSelectedDay(DAYS[0]);
    }
  }, [DAYS, mobileSelectedDay]);

  const teacherSchedule = useMemo(() => {
    const scheduleMap = new Map<string, { classId: string; subject: string }>(); // key: "Day-Period"
    SCHEDULE.forEach((s) => {
      if (s.teacherId === selectedTeacherId) {
        scheduleMap.set(`${s.day}-${s.period}`, { classId: s.classId, subject: s.subject });
      }
    });
    return scheduleMap;
  }, [selectedTeacherId, SCHEDULE]);

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-sky-100 p-2 rounded-xl">
            <User className="w-5 h-5 text-sky-600" />
          </div>
          選擇老師
        </h2>
        <div className="flex flex-wrap gap-2">
          {TEACHERS.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTeacherId(t.id)}
              className={`px-4 py-2 rounded-xl font-semibold transition-all duration-200 ${
                selectedTeacherId === t.id
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-200 scale-105'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-sky-100 p-2 rounded-xl">
            <Calendar className="w-5 h-5 text-sky-600" />
          </div>
          個人課表 - <span className="text-sky-700">{TEACHERS.find(t => t.id === selectedTeacherId)?.name || '未知'}</span>
        </h3>
        
        {/* Mobile View */}
        <div className="block lg:hidden">
          <div className="flex overflow-x-auto gap-2 pb-4 mb-4 custom-scrollbar">
            {DAYS.map(day => (
              <button
                key={day}
                onClick={() => setMobileSelectedDay(day)}
                className={`shrink-0 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 ${
                  mobileSelectedDay === day 
                    ? 'bg-sky-600 text-white shadow-md shadow-sky-200' 
                    : 'bg-slate-50 text-slate-600 border border-slate-200/60 hover:bg-slate-100'
                }`}
              >
                Day {day}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {PERIODS.map(period => {
              const lesson = teacherSchedule.get(`${mobileSelectedDay}-${period}`);
              return (
                <div key={period} className="flex items-center bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                  <div className="w-20 shrink-0 font-bold text-slate-500">第 {period} 節</div>
                  <div className="flex-1">
                    {lesson ? (
                      <div className="flex items-center justify-between bg-white px-5 py-3.5 rounded-xl border border-sky-100 shadow-sm">
                        <span className="font-bold text-sky-800 text-lg">{lesson.classId}</span>
                        <span className="text-sm font-bold text-sky-600 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-100/50">{lesson.subject}</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center bg-white px-4 py-3.5 rounded-xl border border-slate-200 border-dashed text-slate-400 font-semibold">
                        空堂
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop View */}
        <div className="hidden lg:block rounded-2xl overflow-hidden border border-slate-200/60 overflow-x-auto">
          <table className="w-full min-w-[800px] border-collapse bg-white">
            <thead>
              <tr className="bg-slate-50">
                <th className="border-b border-slate-200 p-4 text-left text-sm font-bold text-slate-500 uppercase tracking-wider w-24">節次 \ Day</th>
                {DAYS.map((day) => (
                  <th key={day} className="border-b border-slate-200 p-4 text-center text-sm font-bold text-slate-700 uppercase tracking-wider">
                    Day {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERIODS.map((period) => (
                <tr key={period} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 text-sm font-bold text-slate-500 bg-slate-50/30">
                    第 {period} 節
                  </td>
                  {DAYS.map((day) => {
                    const lesson = teacherSchedule.get(`${day}-${period}`);
                    return (
                      <td key={day} className="p-3 text-center">
                        {lesson ? (
                          <div className="inline-flex flex-col items-center justify-center bg-sky-50 text-sky-900 px-4 py-2 rounded-xl border border-sky-100 min-w-[90px] shadow-sm hover:shadow-md transition-shadow cursor-default">
                            <span className="font-bold text-sky-800 text-base">{lesson.classId}</span>
                            <span className="text-xs font-semibold text-sky-600/80 mt-1">{lesson.subject}</span>
                          </div>
                        ) : (
                          <span className="inline-block bg-slate-50 text-slate-400 px-4 py-2 rounded-xl text-sm font-semibold border border-slate-100">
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
      </div>
    </div>
  );
}

