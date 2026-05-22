"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { ClassData, AppSettings, AttendanceStatus } from '@/lib/types';

interface AttendanceContextType {
  classes: ClassData[];
  activeClassId: string | null;
  setActiveClassId: (id: string | null) => void;
  addClass: (name: string) => void;
  updateClass: (id: string, name: string) => void;
  deleteClass: (id: string) => void;
  addStudent: (classId: string, rollNumber: number) => void;
  updateStudent: (classId: string, oldRoll: number, newRoll: number) => void;
  deleteStudent: (classId: string, rollNumber: number) => void;
  toggleOnDay: (classId: string, date: string) => void;
  markAttendance: (classId: string, date: string, rollNumber: number, status: AttendanceStatus) => void;
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
  activeClass: ClassData | null;
  triggerManualBackup: () => void;
  importData: (jsonData: string) => boolean;
  isLoading: boolean;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

const STORAGE_KEYS = {
  CLASSES: 'attendia_classes_v2',
  SETTINGS: 'attendia_settings_v2',
  ACTIVE_CLASS: 'attendia_active_class_v2'
};

const DEFAULT_SETTINGS: AppSettings = {
  vibrationEnabled: true,
  fineRate: 50,
  theme: 'dark',
  autoBackupEnabled: true,
  lastBackupDate: new Date(0).toISOString(),
};

export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // Initial Load
  useEffect(() => {
    const savedClasses = localStorage.getItem(STORAGE_KEYS.CLASSES);
    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const savedActiveId = localStorage.getItem(STORAGE_KEYS.ACTIVE_CLASS);

    if (savedClasses) setClasses(JSON.parse(savedClasses));
    if (savedSettings) setSettings(JSON.parse(savedSettings));
    if (savedActiveId) setActiveClassId(savedActiveId);
    
    setIsLoading(false);
  }, []);

  // Persist Changes
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      if (activeClassId) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_CLASS, activeClassId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CLASS);
      }
    }
  }, [classes, settings, activeClassId, isLoading]);

  const activeClass = useMemo(() => classes.find(c => c.id === activeClassId) || null, [classes, activeClassId]);

  const addClass = (name: string) => {
    const newClass: ClassData = {
      id: crypto.randomUUID(),
      name,
      userId: 'local-user',
      students: [],
      attendanceLogs: [],
      onDays: []
    };
    setClasses(prev => [...prev, newClass]);
    setActiveClassId(newClass.id);
  };

  const updateClass = (id: string, name: string) => {
    setClasses(prev => prev.map(c => c.id === id ? { ...c, name } : c));
  };

  const deleteClass = (id: string) => {
    setClasses(prev => prev.filter(c => c.id !== id));
    if (activeClassId === id) setActiveClassId(null);
  };

  const addStudent = (classId: string, rollNumber: number) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        if (c.students.some(s => s.rollNumber === rollNumber)) return c;
        const updatedStudents = [...c.students, { rollNumber }].sort((a, b) => a.rollNumber - b.rollNumber);
        return { ...c, students: updatedStudents };
      }
      return c;
    }));
  };

  const updateStudent = (classId: string, oldRoll: number, newRoll: number) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        if (oldRoll !== newRoll && c.students.some(s => s.rollNumber === newRoll)) return c;
        const updatedStudents = c.students.map(s => s.rollNumber === oldRoll ? { ...s, rollNumber: newRoll } : s).sort((a, b) => a.rollNumber - b.rollNumber);
        const updatedLogs = c.attendanceLogs.map(l => l.rollNumber === oldRoll ? { ...l, rollNumber: newRoll } : l);
        return { ...c, students: updatedStudents, attendanceLogs: updatedLogs };
      }
      return c;
    }));
  };

  const deleteStudent = (classId: string, rollNumber: number) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        return {
          ...c,
          students: c.students.filter(s => s.rollNumber !== rollNumber),
          attendanceLogs: c.attendanceLogs.filter(l => l.rollNumber !== rollNumber)
        };
      }
      return c;
    }));
  };

  const toggleOnDay = (classId: string, date: string) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        const exists = c.onDays.find(od => od.date === date);
        const updatedOnDays = exists 
          ? c.onDays.map(od => od.date === date ? { ...od, isOn: !od.isOn } : od)
          : [...c.onDays, { date, isOn: true }];
        return { ...c, onDays: updatedOnDays };
      }
      return c;
    }));
  };

  const markAttendance = (classId: string, date: string, rollNumber: number, status: AttendanceStatus) => {
    // Vibration Logic: Only vibrate if marking 'present' AND they missed the previous on-day
    if (status === 'present' && settings.vibrationEnabled && activeClass) {
      const prevOnDays = activeClass.onDays
        .filter(od => od.isOn && od.date < date)
        .sort((a, b) => b.date.localeCompare(a.date));
      
      if (prevOnDays.length > 0) {
        const lastActiveDate = prevOnDays[0].date;
        const lastLog = activeClass.attendanceLogs.find(l => l.date === lastActiveDate && l.rollNumber === rollNumber);
        
        // If they were absent (marked absent or no record exists for that active day)
        if (!lastLog || lastLog.status === 'absent') {
          if (typeof window !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(200);
          }
        }
      }
    }

    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        const otherLogs = c.attendanceLogs.filter(l => !(l.date === date && l.rollNumber === rollNumber));
        return { ...c, attendanceLogs: [...otherLogs, { date, rollNumber, status }] };
      }
      return c;
    }));
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const triggerManualBackup = useCallback(() => {
    const data = JSON.stringify({ classes, settings }, null, 2);
    const dateStr = new Date().toISOString().split('T')[0];
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Attendia_Backup_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    updateSettings({ lastBackupDate: new Date().toISOString() });
  }, [classes, settings]);

  const importData = (jsonData: string): boolean => {
    try {
      const parsed = JSON.parse(jsonData);
      if (!parsed.classes) return false;
      
      // Restore logic: replace existing data
      setClasses(parsed.classes);
      if (parsed.settings) setSettings(parsed.settings);
      return true;
    } catch (e) {
      return false;
    }
  };

  // Friday 7:00 AM Auto Backup
  useEffect(() => {
    if (!settings.autoBackupEnabled) return;
    
    const checkBackup = () => {
      const now = new Date();
      // Friday = 5
      if (now.getDay() === 5 && now.getHours() === 7) {
        const lastBackup = new Date(settings.lastBackupDate);
        const diffInMs = now.getTime() - lastBackup.getTime();
        const oneDayInMs = 24 * 60 * 60 * 1000;
        
        // Only trigger once per cycle (week)
        if (diffInMs > oneDayInMs * 6) {
          triggerManualBackup();
        }
      }
    };

    const interval = setInterval(checkBackup, 1000 * 60 * 15); // Check every 15 mins
    return () => clearInterval(interval);
  }, [settings.autoBackupEnabled, settings.lastBackupDate, triggerManualBackup]);

  return (
    <AttendanceContext.Provider value={{
      classes, activeClassId, setActiveClassId, addClass, updateClass, deleteClass,
      addStudent, updateStudent, deleteStudent, toggleOnDay, markAttendance, settings, updateSettings,
      activeClass, triggerManualBackup, importData, isLoading
    }}>
      {children}
    </AttendanceContext.Provider>
  );
}

export const useAttendance = () => {
  const context = useContext(AttendanceContext);
  if (!context) throw new Error('useAttendance must be used within an AttendanceProvider');
  return context;
};
