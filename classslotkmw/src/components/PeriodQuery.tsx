import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../DataContext';
import { Search, UserCheck, UserX } from 'lucide-react';

export default function PeriodQuery() {
  const { data } = useData();
  const { days: DAYS, periods: PERIODS, teachers: TEACHERS, schedule: SCHEDULE } = data;

  const [selectedDay, setSelectedDay] = useState(DAYS[0]);
  const [selectedPeriod, setSelectedPeriod] = useState(PERIODS[0]);

  // Reset selection if data changes and current selection is invalid
  useEffect(() => {
    if (!DAYS.includes(selectedDay)) setSelectedDay(DAYS[0]);
    if (!PERIODS.includes(selectedPeriod)) setSelectedPeriod(PERIODS[0]);
  }, [DAYS, PERIODS, selectedDay, selectedPeriod]);

  const { freeTeachers, busyTeachers } = useMemo(() => {
    const lessonsInPeriod = SCHEDULE.filter(
      (s) => s.day === selectedDay && s.period === selectedPeriod
    );
    const busyTeacherIds = new Set(lessonsInPeriod.map((l) => l.teacherId));
    
    let free = [];
    if (data.freeTeachersSchedule && data.freeTeachersSchedule.length > 0) {
      const freeSchedule = data.freeTeachersSchedule.find(s => s.day === selectedDay && s.period === selectedPeriod);
      if (freeSchedule) {
        free = freeSchedule.teachers.map((name, index) => ({ id: `free-${index}`, name }));
      }
    } else {
      free = TEACHERS.filter((t) => !busyTeacherIds.has(t.id));
    }

    const busy = lessonsInPeriod.map((l) => ({
      teacher: TEACHERS.find((t) => t.id === l.teacherId) || { id: l.teacherId, name: '未知' },
      classId: l.classId,
      subject: l.subject,
    })).sort((a, b) => a.classId.localeCompare(b.classId));

    return { freeTeachers: free, busyTeachers: busy };
  }, [selectedDay, selectedPeriod, SCHEDULE, TEACHERS, data.freeTeachersSchedule]);

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60">
        <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
          <div className="bg-sky-100 p-2 rounded-xl">
            <Search className="w-5 h-5 text-sky-600" />
          </div>
          選擇節次
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">Day (循環週)</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 ${
                    selectedDay === day
                      ? 'bg-sky-600 text-white shadow-md shadow-sky-200 scale-105'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  Day {day}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">課節</label>
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((period) => (
                <button
                  key={period}
                  onClick={() => setSelectedPeriod(period)}
                  className={`px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 ${
                    selectedPeriod === period
                      ? 'bg-sky-600 text-white shadow-md shadow-sky-200 scale-105'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                  }`}
                >
                  第 {period} 節
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Free Teachers */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-emerald-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -z-10 opacity-50"></div>
          <h3 className="text-xl font-bold text-emerald-800 mb-6 flex items-center gap-3">
            <div className="bg-emerald-100 p-2 rounded-xl">
              <UserCheck className="w-5 h-5 text-emerald-600" />
            </div>
            空堂老師
            <span className="bg-emerald-100 text-emerald-700 py-0.5 px-2.5 rounded-full text-sm font-bold ml-auto">
              {freeTeachers.length} 人
            </span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {freeTeachers.map((t) => (
              <div key={t.id} className="bg-white text-emerald-700 px-4 py-3 rounded-xl text-sm font-bold text-center border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
                {t.name}
              </div>
            ))}
          </div>
          {freeTeachers.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-emerald-600/50">
              <UserX className="w-12 h-12 mb-3 opacity-20" />
              <p className="font-medium">此節沒有空堂老師</p>
            </div>
          )}
        </div>

        {/* Busy Teachers */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-200/60 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-full -z-10 opacity-50"></div>
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-3">
            <div className="bg-slate-100 p-2 rounded-xl">
              <UserX className="w-5 h-5 text-slate-500" />
            </div>
            上課中老師
            <span className="bg-slate-100 text-slate-600 py-0.5 px-2.5 rounded-full text-sm font-bold ml-auto">
              {busyTeachers.length} 人
            </span>
          </h3>
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {busyTeachers.map((b, i) => (
              <div key={`${b.teacher.id}-${i}`} className="flex justify-between items-center bg-white px-5 py-4 rounded-2xl border border-slate-100 shadow-sm hover:border-sky-100 transition-colors group">
                <span className="font-bold text-slate-700 group-hover:text-sky-700 transition-colors">{b.teacher.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg">{b.subject}</span>
                  <span className="bg-sky-50 text-sky-700 px-3 py-1.5 rounded-xl text-sm font-bold border border-sky-100">
                    {b.classId} 班
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

