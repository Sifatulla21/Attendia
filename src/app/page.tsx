
"use client";

import { useState, useMemo } from 'react';
import { useAttendance } from '@/context/attendance-context';
import { Header } from '@/components/layout/header';
import { NavBar } from '@/components/layout/nav-bar';
import { Button } from '@/components/ui/button';
import { Plus, Edit, Trash2, Search, User, History, CheckCircle2, XCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { AttendanceGrid } from '@/components/attendance/attendance-grid';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const YEARS = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);

export default function HomePage() {
  const { classes, activeClass, addClass, updateClass, deleteClass, setActiveClassId, addStudent, updateStudent, settings, isLoading } = useAttendance();
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [isAddClassOpen, setIsAddClassOpen] = useState(false);
  const [isEditClassOpen, setIsEditClassOpen] = useState(false);
  const [classToDeleteId, setClassToDeleteId] = useState<string | null>(null);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  const [classNameInput, setClassNameInput] = useState('');
  const [studentRollInput, setStudentRollInput] = useState('');
  const [editStudentOldRoll, setEditStudentOldRoll] = useState<number | null>(null);
  const [editStudentNewRoll, setEditStudentNewRoll] = useState('');
  const [searchRollInput, setSearchRollInput] = useState('');

  const handleMonthChange = (monthName: string) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(MONTHS.indexOf(monthName));
    setCurrentDate(newDate);
  };

  const handleYearChange = (yearStr: string) => {
    const newDate = new Date(currentDate);
    newDate.setFullYear(parseInt(yearStr));
    setCurrentDate(newDate);
  };

  const handleAddClass = () => {
    if (classNameInput.trim()) {
      addClass(classNameInput);
      setClassNameInput('');
      setIsAddClassOpen(false);
      toast({ title: "Class Created", description: `"${classNameInput}" has been added.` });
    }
  };

  const handleEditClass = () => {
    if (activeClass && classNameInput.trim()) {
      updateClass(activeClass.id, classNameInput);
      setClassNameInput('');
      setIsEditClassOpen(false);
      toast({ title: "Class Updated", description: "The class name has been changed." });
    }
  };

  const handleConfirmDelete = () => {
    if (classToDeleteId) {
      deleteClass(classToDeleteId);
      toast({ title: "Class Deleted", description: "Class records were removed." });
      setClassToDeleteId(null);
    }
  };

  const handleAddStudent = () => {
    const roll = parseInt(studentRollInput);
    if (activeClass && !isNaN(roll)) {
      addStudent(activeClass.id, roll);
      setStudentRollInput('');
      setIsAddStudentOpen(false);
      toast({ title: "Student Added", description: `Roll ${roll} added to class.` });
    }
  };

  const handleUpdateStudent = () => {
    const roll = parseInt(editStudentNewRoll);
    if (activeClass && editStudentOldRoll !== null && !isNaN(roll)) {
      updateStudent(activeClass.id, editStudentOldRoll, roll);
      setEditStudentNewRoll('');
      setEditStudentOldRoll(null);
      setIsEditStudentOpen(false);
      toast({ title: "Student Updated", description: `Roll changed from ${editStudentOldRoll} to ${roll}.` });
    }
  };

  const triggerEditStudent = (roll: number) => {
    setEditStudentOldRoll(roll);
    setEditStudentNewRoll(roll.toString());
    setIsEditStudentOpen(true);
  };

  const searchedStudentData = useMemo(() => {
    const roll = parseInt(searchRollInput);
    if (!activeClass || isNaN(roll)) return null;
    
    const student = activeClass.students.find(s => s.rollNumber === roll);
    if (!student) return null;

    const logs = activeClass.attendanceLogs.filter(l => l.rollNumber === roll);
    const presentCount = logs.filter(l => l.status === 'present').length;
    
    const activeOnDays = activeClass.onDays.filter(od => od.isOn);
    const absentDates = activeOnDays.filter(od => {
      const log = logs.find(l => l.date === od.date);
      return !log || log.status === 'absent';
    }).map(od => od.date).sort((a,b) => b.localeCompare(a));

    return { student, logs, presentCount, absentCount: absentDates.length, absentDates };
  }, [activeClass, searchRollInput]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-teal"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen pb-20 md:pb-0 md:pl-20">
      <Header />
      <NavBar />
      
      <main className="flex-1 container mx-auto p-4 md:p-8 space-y-6">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Select Class</h2>
            <div className="flex items-center gap-2">
              <Button 
                onClick={() => setIsSearchOpen(true)}
                variant="outline"
                size="sm"
                className="border-brand-amber text-brand-amber hover:bg-brand-amber/10 h-9 rounded-xl"
              >
                <Search className="h-4 w-4 mr-1" /> Search Roll
              </Button>
              <Button 
                onClick={() => setIsAddClassOpen(true)}
                variant="outline" 
                size="sm" 
                className="border-brand-teal text-brand-teal hover:bg-brand-teal/10 h-9 rounded-xl"
              >
                <Plus className="h-4 w-4 mr-1" /> Add Class
              </Button>
            </div>
          </div>

          {classes.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-3xl bg-muted/30">
              <p className="text-muted-foreground text-center font-medium">No classes yet. Create one to get started!</p>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {classes.map((cls) => (
                <button
                  key={cls.id}
                  onClick={() => setActiveClassId(cls.id)}
                  className={cn(
                    "px-6 py-2.5 rounded-full whitespace-nowrap text-sm font-semibold transition-all border",
                    activeClass?.id === cls.id 
                      ? "bg-brand-teal text-white border-brand-teal shadow-lg shadow-brand-teal/20 scale-105" 
                      : "bg-card text-muted-foreground border-border hover:border-brand-teal hover:text-brand-teal"
                  )}
                >
                  {cls.name}
                </button>
              ))}
            </div>
          )}
        </section>

        {activeClass && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-card p-4 rounded-3xl border shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Select value={MONTHS[currentDate.getMonth()]} onValueChange={handleMonthChange}>
                    <SelectTrigger className="w-[140px] h-10 rounded-xl border-brand-teal text-brand-teal font-bold">
                      <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  <Select value={currentDate.getFullYear().toString()} onValueChange={handleYearChange}>
                    <SelectTrigger className="w-[100px] h-10 rounded-xl border-brand-teal text-brand-teal font-bold">
                      <SelectValue placeholder="Year" />
                    </SelectTrigger>
                    <SelectContent>
                      {YEARS.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="border-brand-amber text-brand-amber hover:bg-brand-amber/10 h-10 rounded-xl"
                  onClick={() => {
                    setClassNameInput(activeClass.name);
                    setIsEditClassOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4 mr-1.5" /> Edit Name
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="border-brand-coral text-brand-coral hover:bg-brand-coral/10 h-10 rounded-xl"
                  onClick={() => setClassToDeleteId(activeClass.id)}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" /> Delete Class
                </Button>
                <Button 
                  variant="default" 
                  size="sm" 
                  className="bg-brand-teal hover:bg-brand-teal/90 text-white h-10 rounded-xl px-4"
                  onClick={() => setIsAddStudentOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-1.5" /> Add Student
                </Button>
              </div>
            </div>

            <AttendanceGrid 
              classId={activeClass.id} 
              month={currentDate} 
              onEditStudent={triggerEditStudent}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <Dialog open={isAddClassOpen} onOpenChange={setIsAddClassOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Create New Class</DialogTitle></DialogHeader>
          <div className="py-4">
            <Input 
              placeholder="Enter Class Name (e.g. CS 101)" 
              value={classNameInput} 
              onChange={e => setClassNameInput(e.target.value)} 
              className="rounded-xl h-12" 
              onKeyDown={(e) => e.key === 'Enter' && handleAddClass()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddClassOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleAddClass} className="rounded-xl bg-brand-teal text-white">Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditClassOpen} onOpenChange={setIsEditClassOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Edit Class Name</DialogTitle></DialogHeader>
          <div className="py-4">
            <Input 
              value={classNameInput} 
              onChange={e => setClassNameInput(e.target.value)} 
              className="rounded-xl h-12" 
              onKeyDown={(e) => e.key === 'Enter' && handleEditClass()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditClassOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleEditClass} className="rounded-xl bg-brand-teal text-white">Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={classToDeleteId !== null} onOpenChange={(open) => !open && setClassToDeleteId(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the class and all associated student attendance records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-brand-coral hover:bg-brand-coral/90 text-white rounded-xl">Delete Class</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Add New Student</DialogTitle></DialogHeader>
          <div className="py-4">
            <Label className="mb-2 block">Student Roll Number</Label>
            <Input 
              type="number" 
              placeholder="Roll (Numerical only)" 
              value={studentRollInput} 
              onChange={e => setStudentRollInput(e.target.value)} 
              className="rounded-xl h-12"
              onKeyDown={(e) => e.key === 'Enter' && handleAddStudent()}
            />
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsAddStudentOpen(false)} className="rounded-xl">Cancel</Button><Button onClick={handleAddStudent} className="rounded-xl bg-brand-teal text-white">Add Student</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditStudentOpen} onOpenChange={setIsEditStudentOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Edit Student Roll</DialogTitle></DialogHeader>
          <div className="py-4">
            <Label className="mb-2 block">Roll Number</Label>
            <Input 
              type="number" 
              value={editStudentNewRoll} 
              onChange={e => setEditStudentNewRoll(e.target.value)} 
              className="rounded-xl h-12"
              onKeyDown={(e) => e.key === 'Enter' && handleUpdateStudent()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditStudentOpen(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={handleUpdateStudent} className="rounded-xl bg-brand-teal text-white">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-brand-teal" /> Find Student Record
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Search by Roll Number</Label>
              <Input 
                placeholder="Enter Roll..." 
                value={searchRollInput} 
                onChange={e => setSearchRollInput(e.target.value)} 
                className="rounded-xl h-12"
              />
            </div>

            {searchedStudentData ? (
              <div className="p-4 rounded-2xl bg-muted/30 border space-y-4 animate-in fade-in zoom-in-95 duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-brand-teal/10 p-2 rounded-xl">
                      <User className="h-6 w-6 text-brand-teal" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">Roll {searchedStudentData.student.rollNumber}</h4>
                      <p className="text-xs text-muted-foreground uppercase tracking-widest">Student Summary</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-brand-emerald/10 p-3 rounded-xl border border-brand-emerald/20 flex flex-col items-center">
                    <CheckCircle2 className="h-4 w-4 text-brand-emerald mb-1" />
                    <span className="text-sm font-bold text-brand-emerald">{searchedStudentData.presentCount}</span>
                    <span className="text-[10px] text-muted-foreground">Present</span>
                  </div>
                  <div className="bg-brand-coral/10 p-3 rounded-xl border border-brand-coral/20 flex flex-col items-center">
                    <XCircle className="h-4 w-4 text-brand-coral mb-1" />
                    <span className="text-sm font-bold text-brand-coral">{searchedStudentData.absentCount}</span>
                    <span className="text-[10px] text-muted-foreground">Absent</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h5 className="text-xs font-bold flex items-center gap-2 text-brand-coral"><XCircle className="h-3.5 w-3.5" /> Absent Dates</h5>
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                    {searchedStudentData.absentDates.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic text-center py-4 bg-muted/20 rounded-xl">Perfect attendance! No absent records.</p>
                    ) : (
                      searchedStudentData.absentDates.map((dateStr, idx) => (
                        <div key={`${searchedStudentData.student.rollNumber}-absent-${idx}`} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-background border border-brand-coral/20">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-coral" />
                            <span className="font-medium">{format(parseISO(dateStr), 'EEEE, MMM dd, yyyy')}</span>
                          </div>
                          <span className="font-bold text-brand-coral uppercase text-[9px]">ABSENT</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <p className="text-xs text-center text-muted-foreground">
                    Estimated Fine: <span className="font-bold text-brand-coral">{searchedStudentData.absentCount * settings.fineRate} BDT</span>
                  </p>
                </div>
              </div>
            ) : searchRollInput && (
              <div className="text-center py-6 text-muted-foreground bg-muted/20 rounded-2xl border border-dashed">
                <p className="text-sm">Student with Roll {searchRollInput} not found.</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsSearchOpen(false)} className="rounded-xl w-full">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
