export type AttendanceStatus = 'present' | 'absent';

export interface AttendanceRecord {
  rollNumber: number;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
}

export interface OnDayRecord {
  date: string; // YYYY-MM-DD
  isOn: boolean;
}

export interface Student {
  rollNumber: number;
  name?: string;
}

export interface ClassData {
  id: string;
  name: string;
  userId: string;
  students: Student[];
  attendanceLogs: AttendanceRecord[];
  onDays: OnDayRecord[];
}

export interface AppSettings {
  vibrationEnabled: boolean;
  fineRate: number;
  theme: 'light' | 'dark';
  autoBackupEnabled: boolean;
  lastBackupDate: string; // ISO string
}

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}
