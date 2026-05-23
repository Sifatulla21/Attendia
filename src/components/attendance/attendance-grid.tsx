
"use client";

import { useState } from 'react';
import { useAttendance } from '@/context/attendance-context';
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';
import { cn } from '@/lib/utils';
import { Check, X, UserMinus, Edit2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface AttendanceGridProps {
  classId: string;
  month: Date;
  onEditStudent: (roll: number) => void;
}

export function AttendanceGrid({ classId, month, onEditStudent }: AttendanceGridProps) {
  const { activeClass, toggleOnDay, markAttendance, deleteStudent } = useAttendance();
  const [studentToDelete, setStudentToDelete] = useState<number | null>(null);
  
  if (!activeClass) return null;

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(month),
    end: endOfMonth(month),
  });

  const students = [...activeClass.students].sort((a, b) => a.rollNumber - b.rollNumber);

  const getAttendanceStatus = (rollNumber: number, date: string) => {
    return activeClass.attendanceLogs.find(log => log.rollNumber === rollNumber && log.date === date)?.status;
  };

  const isOnDay = (date: string) => {
    return activeClass.onDays.find(od => od.date === date)?.isOn || false;
  };

  const confirmDeleteStudent = () => {
    if (studentToDelete !== null) {
      deleteStudent(classId, studentToDelete);
      toast({ title: "Student Removed", description: `Roll ${studentToDelete} has been deleted.` });
      setStudentToDelete(null);
    }
  };

  return (
    <div className="relative rounded-3xl border bg-card overflow-hidden flex flex-col shadow-lg">
      <div className="overflow-auto max-h-[70vh] scrollbar-thin">
        <table className="w-full border-collapse table-fixed min-w-[1400px]">
          <thead>
            <tr className="bg-card">
              <th className="sticky-both w-24 px-4 py-4 text-left font-bold text-sm bg-card border-b border-r text-foreground z-40">
                Roll
              </th>
              {daysInMonth.map((day, idx) => (
                <th key={`date-header-${day.getTime()}-${idx}`} className="sticky-row w-16 px-1 py-4 text-center text-xs font-semibold bg-card border-b border-r z-30">
                  <div className="flex flex-col">
                    <span className="text-muted-foreground font-medium">{format(day, 'E')}</span>
                    <span className="text-base font-bold text-brand-teal">{format(day, 'd')}</span>
                  </div>
                </th>
              ))}
            </tr>
            <tr className="bg-muted/30">
              <th className="sticky-col left-0 px-4 py-3 text-left font-bold text-[10px] uppercase tracking-wider bg-muted border-b border-r text-muted-foreground z-30">
                Active?
              </th>
              {daysInMonth.map((day, idx) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const active = isOnDay(dateStr);
                return (
                  <th key={`on-day-status-${dateStr}-${idx}`} className="px-1 py-3 text-center border-b border-r bg-muted/20">
                    <button
                      onClick={() => toggleOnDay(classId, dateStr)}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center mx-auto",
                        active ? "bg-brand-teal border-brand-teal text-white" : "bg-transparent border-input"
                      )}
                    >
                      {active && <Check className="h-4 w-4" />}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={daysInMonth.length + 1} className="p-20 text-center text-muted-foreground italic bg-card">No students added.</td>
              </tr>
            ) : (
              students.map((student, sIdx) => (
                <tr key={`row-${activeClass.id}-${student.rollNumber}-${sIdx}`} className="hover:bg-muted/10 transition-colors bg-card">
                  <td className="sticky-col left-0 px-4 py-4 font-mono font-bold text-brand-teal bg-card border-b border-r z-20">
                    <div className="flex items-center justify-between group">
                      <span>{student.rollNumber}</span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => onEditStudent(student.rollNumber)} className="p-0.5 text-brand-amber hover:bg-brand-amber/10 rounded"><Edit2 className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setStudentToDelete(student.rollNumber)} className="p-0.5 text-brand-coral hover:bg-brand-coral/10 rounded"><UserMinus className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </td>
                  {daysInMonth.map((day, dIdx) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const onDay = isOnDay(dateStr);
                    const status = getAttendanceStatus(student.rollNumber, dateStr);
                    const isAbsent = status === 'absent' || (!status && onDay);
                    return (
                      <td key={`cell-${student.rollNumber}-${dateStr}-${dIdx}`} className={cn("p-1.5 border-b border-r bg-card", !onDay && "opacity-10")}>
                        <button
                          disabled={!onDay}
                          onClick={() => markAttendance(classId, dateStr, student.rollNumber, status === 'present' ? 'absent' : 'present')}
                          className={cn(
                            "w-full h-11 rounded-xl flex items-center justify-center transition-all",
                            onDay && status === 'present' && "bg-brand-emerald text-white",
                            onDay && isAbsent && "bg-brand-coral text-white",
                            onDay && !status && !isAbsent && "bg-muted/50"
                          )}
                        >
                          {onDay && status === 'present' && <Check className="h-5 w-5" />}
                          {onDay && isAbsent && <X className="h-5 w-5" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
          {students.length > 0 && (
            <tfoot>
               <tr className="bg-muted font-bold">
                 <td className="sticky-col left-0 px-4 py-4 text-[10px] uppercase tracking-wider bg-muted border-r text-muted-foreground z-20">
                    Present
                 </td>
                 {daysInMonth.map((day, dIdx) => {
                   const dateStr = format(day, 'yyyy-MM-dd');
                   const onDay = isOnDay(dateStr);
                   const presentCount = students.filter(s => getAttendanceStatus(s.rollNumber, dateStr) === 'present').length;
                   return (
                     <td key={`total-present-${dateStr}`} className={cn("px-1 py-4 text-center border-r bg-muted", !onDay && "opacity-10")}>
                       {onDay ? (
                         <span className="text-brand-teal text-base">{presentCount}</span>
                       ) : '-'}
                     </td>
                   );
                 })}
               </tr>
            </tfoot>
          )}
        </table>
      </div>
      <AlertDialog open={studentToDelete !== null} onOpenChange={(open) => !open && setStudentToDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader><AlertDialogTitle>Remove Student?</AlertDialogTitle><AlertDialogDescription>Delete Student Roll {studentToDelete} and history?</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={confirmDeleteStudent} className="bg-brand-coral text-white">Remove</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
