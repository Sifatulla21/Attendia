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
      toast({ title: "Student Removed", description: `Roll ${studentToDelete} has been deleted from the class.` });
      setStudentToDelete(null);
    }
  };

  return (
    <div className="relative rounded-3xl border bg-black overflow-hidden flex flex-col shadow-2xl">
      <div className="overflow-auto max-h-[70vh] scrollbar-thin scrollbar-thumb-zinc-700">
        <table className="w-full border-collapse table-fixed min-w-[1200px] bg-black">
          <thead>
            {/* Header Row: Dates */}
            <tr className="bg-black">
              <th className="sticky-both w-44 px-4 py-4 text-left font-bold text-sm bg-black border-b border-r border-zinc-800 text-zinc-100 z-40">
                Roll Number
              </th>
              {daysInMonth.map((day, idx) => (
                <th key={`date-header-${day.getTime()}-${idx}`} className="sticky-row w-16 px-1 py-4 text-center text-xs font-semibold bg-black border-b border-r border-zinc-800 z-30">
                  <div className="flex flex-col">
                    <span className="text-zinc-500 font-medium">{format(day, 'E')}</span>
                    <span className="text-base font-bold text-brand-teal">{format(day, 'd')}</span>
                  </div>
                </th>
              ))}
            </tr>

            {/* "On Day" Logic Row */}
            <tr className="bg-black">
              <th className="sticky-col left-0 px-4 py-3 text-left font-bold text-xs bg-zinc-950 border-b border-r border-zinc-800 text-zinc-400 z-30">
                Class Active?
              </th>
              {daysInMonth.map((day, idx) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const active = isOnDay(dateStr);
                return (
                  <th key={`on-day-status-${dateStr}-${idx}`} className="px-1 py-3 text-center border-b border-r border-zinc-800">
                    <button
                      onClick={() => toggleOnDay(classId, dateStr)}
                      className={cn(
                        "w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center mx-auto",
                        active ? "bg-brand-teal border-brand-teal text-white shadow-lg shadow-brand-teal/20" : "bg-transparent border-zinc-700 hover:border-brand-teal/50"
                      )}
                    >
                      {active && <Check className="h-4 w-4" />}
                    </button>
                    <span className={cn("text-[9px] block mt-1 uppercase font-bold tracking-tighter", active ? "text-brand-teal" : "text-zinc-600")}>
                      {active ? "On" : "Off"}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {students.length === 0 ? (
              <tr className="bg-black">
                <td colSpan={daysInMonth.length + 1} className="p-20 text-center text-zinc-500 italic">
                  No students added to this class yet.
                </td>
              </tr>
            ) : (
              students.map((student, sIdx) => (
                <tr key={`student-row-${activeClass.id}-${student.rollNumber}-${sIdx}`} className="hover:bg-zinc-900 transition-colors bg-black">
                  <td className="sticky-col left-0 px-4 py-4 font-mono font-bold text-brand-teal bg-black border-b border-r border-zinc-800 flex items-center justify-between group z-20">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-brand-teal/10 flex items-center justify-center text-xs text-brand-teal">
                        {student.rollNumber}
                      </div>
                    </div>
                    {/* Management Buttons */}
                    <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onEditStudent(student.rollNumber);
                        }}
                        className="p-1.5 hover:bg-brand-amber/20 text-brand-amber rounded-lg transition-colors"
                        title="Edit Student"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setStudentToDelete(student.rollNumber);
                        }}
                        className="p-1.5 hover:bg-brand-coral/20 text-brand-coral rounded-lg transition-colors"
                        title="Delete Student"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  {daysInMonth.map((day, dIdx) => {
                    const dateStr = format(day, 'yyyy-MM-dd');
                    const onDay = isOnDay(dateStr);
                    const status = getAttendanceStatus(student.rollNumber, dateStr);
                    const isAbsent = status === 'absent' || (!status && onDay);
                    
                    return (
                      <td 
                        key={`cell-${activeClass.id}-${student.rollNumber}-${dateStr}-${dIdx}`}
                        className={cn(
                          "p-1.5 border-b border-r border-zinc-800 transition-all",
                          !onDay && "bg-brand-coral/5 opacity-10"
                        )}
                      >
                        <button
                          disabled={!onDay}
                          onClick={() => {
                            const nextStatus = status === 'present' ? 'absent' : 'present';
                            markAttendance(classId, dateStr, student.rollNumber, nextStatus);
                          }}
                          className={cn(
                            "w-full h-11 rounded-xl flex items-center justify-center transition-all transform active:scale-95",
                            onDay && status === 'present' && "bg-brand-emerald text-white shadow-md shadow-brand-emerald/20",
                            onDay && isAbsent && "bg-brand-coral text-white shadow-md shadow-brand-coral/20",
                            onDay && !status && !isAbsent && "bg-zinc-900/50 hover:bg-zinc-800/50 border border-dashed border-zinc-700",
                            !onDay && "cursor-not-allowed opacity-20"
                          )}
                        >
                          {onDay && status === 'present' && <Check className="h-5 w-5 stroke-[3px]" />}
                          {onDay && isAbsent && <X className="h-5 w-5 stroke-[3px]" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>

          <tfoot>
            <tr className="bg-black">
              <td className="sticky-col left-0 px-4 py-5 font-bold text-sm bg-black border-t border-r border-zinc-800 text-zinc-100 z-30">
                Present Count
              </td>
              {daysInMonth.map((day, dIdx) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const onDay = isOnDay(dateStr);
                const count = activeClass.attendanceLogs.filter(log => log.date === dateStr && log.status === 'present').length;
                return (
                  <td key={`summary-col-${dateStr}-${dIdx}`} className="px-1 py-5 text-center border-t border-r border-zinc-800 bg-zinc-950">
                    <span className={cn(
                      "text-sm font-bold", 
                      onDay ? (count > 0 ? "text-brand-teal" : "text-zinc-600") : "text-zinc-800"
                    )}>
                      {onDay ? count : "-"}
                    </span>
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>

      <AlertDialog open={studentToDelete !== null} onOpenChange={(open) => !open && setStudentToDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Student?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete Student Roll {studentToDelete} and all their attendance history from this class.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteStudent} className="bg-brand-coral hover:bg-brand-coral/90 text-white rounded-xl">Remove Student</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
