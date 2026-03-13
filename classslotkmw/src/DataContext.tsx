import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { DAYS, PERIODS, CLASSES, SUBJECTS, TEACHERS, SCHEDULE, Lesson } from './data';

interface SubstitutionRecord {
  id: string;
  date: string; // e.g., "2024-03-13"
  day: string;  // e.g., "Day A"
  period: number;
  absentTeacherId: string;
  substituteTeacherId: string;
  classId: string;
  subject: string;
  timestamp: number;
}

interface AppData {
  days: string[];
  periods: number[];
  classes: string[];
  subjects: string[];
  teachers: { id: string; name: string }[];
  schedule: Lesson[];
  freeTeachersSchedule?: { day: string; period: number; teachers: string[] }[];
  substitutionRecords?: SubstitutionRecord[];
}

interface DataContextType {
  data: AppData;
  updateData: (newData: Partial<AppData>, password?: string) => Promise<void>;
  addSubstitutionRecord: (record: Omit<SubstitutionRecord, 'id' | 'timestamp'>, password?: string) => Promise<void>;
  deleteSubstitutionRecord: (recordId: string, password?: string) => Promise<void>;
  isLoading: boolean;
}

const defaultData: AppData = {
  days: DAYS,
  periods: PERIODS,
  classes: CLASSES,
  subjects: SUBJECTS,
  teachers: TEACHERS,
  schedule: SCHEDULE,
  freeTeachersSchedule: [],
  substitutionRecords: [],
};

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch('/api/data')
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('No data');
      })
      .then(fetchedData => {
        setData(fetchedData);
        setIsLoading(false);
      })
      .catch(() => {
        // Fallback to default data
        setIsLoading(false);
      });
  }, []);

  const updateData = async (newData: Partial<AppData>, password?: string) => {
    const updatedData = { ...data, ...newData };
    
    if (password) {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, data: updatedData })
      });
      
      if (!res.ok) {
        throw new Error('儲存失敗，密碼錯誤或伺服器錯誤');
      }
    }
    
    setData(updatedData);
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

  const deleteSubstitutionRecord = async (recordId: string, password?: string) => {
    const updatedRecords = (data.substitutionRecords || []).filter(r => r.id !== recordId);
    await updateData({ substitutionRecords: updatedRecords }, password);
  };

  return (
    <DataContext.Provider value={{ data, updateData, addSubstitutionRecord, deleteSubstitutionRecord, isLoading }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
