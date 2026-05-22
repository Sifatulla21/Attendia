"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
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
  exportData: () => string;
  importData: (json: string) => boolean;
  triggerManualBackup: () => void;
}

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

const DEFAULT_SETTINGS: AppSettings = {
  vibrationEnabled: true,
  fineRate: 50,
  theme: 'dark',
  autoBackupEnabled: false,
  lastBackupDate: new Date(0).toISOString(), // Start from the beginning of time
};

const DATA_KEY = 'attendia_app_data_v2';
const SETTINGS_KEY = 'attendia_app_settings_v2';

const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const storedData = localStorage.getItem(DATA_KEY);
    const storedSettings = localStorage.getItem(SETTINGS_KEY);
    
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData);
        setClasses(parsed);
        if (parsed.length > 0) setActiveClassId(parsed[0].id);
      } catch (e) {
        console.error("Failed to parse stored data", e);
      }
    }
    
    if (storedSettings) {
      try {
        const parsedSettings = JSON.parse(storedSettings);
        setSettings(prev => ({ ...prev, ...parsedSettings }));
      } catch (e) {
        console.error("Failed to parse stored settings", e);
      }
    }
    setIsInitialized(true);
  }, []);

  useEffect(() => {
    if (isInitialized) {
      localStorage.setItem(DATA_KEY, JSON.stringify(classes));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
  }, [classes, settings, isInitialized]);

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
    
    setSettings(prev => ({
      ...prev,
      lastBackupDate: new Date().toISOString(),
    }));
  }, [classes, settings]);

  // Handle Auto-Backup logic: Every Friday at 7 AM
  useEffect(() => {
    if (!isInitialized || !settings.autoBackupEnabled) return;

    const checkAutoBackup = () => {
      const now = new Date();
      
      // Calculate most recent Friday at 7 AM
      // Sunday=0, Monday=1, ..., Friday=5, Saturday=6
      const day = now.getDay();
      const diffToFriday = (day + 2) % 7; // distance from Friday (Friday=0, Sat=1, Sun=2, Mon=3, Tue=4, Wed=5, Thu=6)
      
      const lastFriday7AM = new Date(now);
      lastFriday7AM.setDate(now.getDate() - diffToFriday);
      lastFriday7AM.setHours(7, 0, 0, 0);

      // If it's Friday but before 7 AM, the "last" target was a week ago
      if (now < lastFriday7AM) {
        lastFriday7AM.setDate(lastFriday7AM.getDate() - 7);
      }

      const lastBackupDate = new Date(settings.lastBackupDate);

      // If the last backup happened before the most recent Friday 7 AM threshold, trigger it
      if (lastBackupDate < lastFriday7AM) {
        triggerManualBackup();
      }
    };

    // Check once on initialization/settings change
    checkAutoBackup();
    
    // Also set an interval to check occasionally while the app is open
    const interval = setInterval(checkAutoBackup, 1000 * 60 * 15); // Every 15 mins
    return () => clearInterval(interval);

  }, [isInitialized, settings.autoBackupEnabled, settings.lastBackupDate, triggerManualBackup]);

  const addClass = (name: string) => {
    const newClass: ClassData = {
      id: generateId(),
      name,
      userId: 'local_user',
      students: [],
      attendanceLogs: [],
      onDays: [],
    };
    setClasses(prev => [...prev, newClass]);
    setActiveClassId(newClass.id);
  };

  const updateClass = (id: string, name: string) => {
    setClasses(prev => prev.map(c => c.id === id ? { ...c, name } : c));
  };

  const deleteClass = (id: string) => {
    setClasses(prev => {
      const remaining = prev.filter(c => c.id !== id);
      if (activeClassId === id) {
        setActiveClassId(remaining.length > 0 ? remaining[0].id : null);
      }
      return remaining;
    });
  };

  const addStudent = (classId: string, rollNumber: number) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        if (c.students.some(s => s.rollNumber === rollNumber)) return c;
        return {
          ...c,
          students: [...c.students, { rollNumber }].sort((a, b) => a.rollNumber - b.rollNumber)
        };
      }
      return c;
    }));
  };

  const updateStudent = (classId: string, oldRoll: number, newRoll: number) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        if (oldRoll !== newRoll && c.students.some(s => s.rollNumber === newRoll)) return c;
        return {
          ...c,
          students: c.students.map(s => s.rollNumber === oldRoll ? { ...s, rollNumber: newRoll } : s).sort((a, b) => a.rollNumber - b.rollNumber),
          attendanceLogs: c.attendanceLogs.map(l => l.rollNumber === oldRoll ? { ...l, rollNumber: newRoll } : l)
        };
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
          attendanceLogs: c.attendanceLogs.filter(log => log.rollNumber !== rollNumber)
        };
      }
      return c;
    }));
  };

  const toggleOnDay = (classId: string, date: string) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        const exists = c.onDays.find(od => od.date === date);
        const willBeOn = exists ? !exists.isOn : true;
        let updatedLogs = [...c.attendanceLogs];
        
        if (willBeOn) {
          c.students.forEach(student => {
            const hasLog = updatedLogs.some(l => l.date === date && l.rollNumber === student.rollNumber);
            if (!hasLog) {
              updatedLogs.push({ date, rollNumber: student.rollNumber, status: 'absent' });
            }
          });
        }
        
        return { 
          ...c, 
          onDays: exists 
            ? c.onDays.map(od => od.date === date ? { ...od, isOn: !od.isOn } : od) 
            : [...c.onDays, { date, isOn: true }],
          attendanceLogs: updatedLogs
        };
      }
      return c;
    }));
  };

  const markAttendance = (classId: string, date: string, rollNumber: number, status: AttendanceStatus) => {
    setClasses(prev => prev.map(c => {
      if (c.id === classId) {
        if (settings.vibrationEnabled && status === 'present') {
          if (typeof window !== 'undefined' && window.navigator.vibrate) {
            window.navigator.vibrate(200);
          }
        }
        const filtered = c.attendanceLogs.filter(log => !(log.date === date && log.rollNumber === rollNumber));
        return { ...c, attendanceLogs: [...filtered, { date, rollNumber, status }] };
      }
      return c;
    }));
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const exportData = () => JSON.stringify({ classes, settings }, null, 2);

  const importData = useCallback((json: string) => {
    try {
      const parsed = JSON.parse(json);
      let newClasses = parsed.classes || (Array.isArray(parsed) ? parsed : null);
      if (!newClasses) return false;
      
      const sanitized = newClasses.map((c: any) => {
        const students = c.students || [];
        let logs = c.attendanceLogs || [];
        const onDays = c.onDays || [];

        onDays.forEach((od: any) => {
          if (od.isOn) {
            students.forEach((s: any) => {
              const hasLog = logs.some((l: any) => l.date === od.date && l.rollNumber === s.rollNumber);
              if (!hasLog) {
                logs.push({ date: od.date, rollNumber: s.rollNumber, status: 'absent' });
              }
            });
          }
        });

        return {
          ...c,
          id: c.id || generateId(),
          userId: 'local_user',
          students,
          attendanceLogs: logs,
          onDays,
        };
      });
      
      setClasses(sanitized);
      if (parsed.settings) {
        setSettings(prev => ({ ...prev, ...parsed.settings }));
      }
      if (sanitized.length > 0) setActiveClassId(sanitized[0].id);
      return true;
    } catch (e) {
      return false;
    }
  }, []);

  return (
    <AttendanceContext.Provider value={{
      classes, activeClassId, setActiveClassId, addClass, updateClass, deleteClass,
      addStudent, updateStudent, deleteStudent, toggleOnDay, markAttendance, settings, updateSettings,
      activeClass: classes.find(c => c.id === activeClassId) || null, exportData, importData, triggerManualBackup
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
