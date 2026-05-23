
"use client";

import { useState, useMemo } from 'react';
import { Header } from '@/components/layout/header';
import { NavBar } from '@/components/layout/nav-bar';
import { useAttendance } from '@/context/attendance-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, FileText, Calendar as CalendarIcon, DollarSign, Layout } from 'lucide-react';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const YEARS = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);

export default function HistoryPage() {
  const { classes, activeClass, setActiveClassId, settings, updateSettings } = useAttendance();
  const [searchRoll, setSearchRoll] = useState('');
  const [isRangeMode, setIsRangeMode] = useState(false);
  
  const [startMonth, setStartMonth] = useState(new Date().getMonth());
  const [startYear, setStartYear] = useState(new Date().getFullYear());
  const [endMonth, setEndMonth] = useState(new Date().getMonth());
  const [endYear, setEndYear] = useState(new Date().getFullYear());

  const filteredData = useMemo(() => {
    if (!activeClass) return { students: [], totalOnDays: 0 };

    const startDate = startOfMonth(new Date(startYear, startMonth));
    const endDate = isRangeMode 
      ? endOfMonth(new Date(endYear, endMonth))
      : endOfMonth(new Date(startYear, startMonth));

    const rangeOnDays = (activeClass.onDays || []).filter(od => {
      if (!od?.date) return false;
      try {
        const d = parseISO(od.date);
        return od.isOn && isWithinInterval(d, { start: startDate, end: endDate });
      } catch (e) {
        return false;
      }
    });

    const studentStats = (activeClass.students || [])
      .filter(s => searchRoll === '' || s.rollNumber.toString().includes(searchRoll))
      .map(s => {
        const presents = (activeClass.attendanceLogs || []).filter(log => {
          if (!log?.date) return false;
          try {
            const d = parseISO(log.date);
            const classDay = activeClass.onDays.find(od => od.date === log.date);
            return log.rollNumber === s.rollNumber && 
                   log.status === 'present' && 
                   isWithinInterval(d, { start: startDate, end: endDate }) &&
                   classDay?.isOn;
          } catch (e) {
            return false;
          }
        }).length;

        const absences = rangeOnDays.filter(od => {
          const log = (activeClass.attendanceLogs || []).find(l => 
            l.date === od.date && l.rollNumber === s.rollNumber
          );
          return !log || log.status === 'absent';
        }).length;

        return { ...s, absences, presents, fine: absences * (settings.fineRate || 0) };
      })
      .sort((a, b) => a.rollNumber - b.rollNumber);

    return { students: studentStats, totalOnDays: rangeOnDays.length };
  }, [activeClass, startMonth, startYear, endMonth, endYear, isRangeMode, settings.fineRate, searchRoll]);

  const handleExportPDF = () => {
    if (!activeClass) return;
    const doc = new jsPDF();
    const period = isRangeMode
      ? `Period: ${MONTHS[startMonth]} ${startYear} - ${MONTHS[endMonth]} ${endYear}`
      : `Period: ${MONTHS[startMonth]} ${startYear}`;
    
    doc.setFontSize(16);
    doc.text(`Attendance Report: ${activeClass.name}`, 14, 15);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(period, 14, 22);
    doc.text(`Total On Days: ${filteredData.totalOnDays} | Fine Rate: ${settings.fineRate} BDT/Absence`, 14, 27);

    const tableData = filteredData.students.map(s => [s.rollNumber, s.presents, s.absences, `${s.fine} BDT`]);
    autoTable(doc, {
      startY: 32,
      head: [['Roll', 'Presents', 'Absences', 'Fine']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [0, 125, 138] },
      margin: { top: 32 },
    });
    doc.save(`Attendia_${activeClass.name}_Report.pdf`);
  };

  return (
    <div className="flex flex-col min-h-screen pb-20 md:pb-0 md:pl-20">
      <Header />
      <NavBar />
      
      <main className="flex-1 container mx-auto p-4 md:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border rounded-3xl p-6 shadow-sm flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-brand-teal p-3 rounded-2xl text-white">
                <Layout className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Class</h2>
                <p className="text-muted-foreground text-sm">Select for history</p>
              </div>
            </div>
            <Select value={activeClass?.id || ""} onValueChange={setActiveClassId}>
              <SelectTrigger className="w-[180px] rounded-xl h-11 border-brand-teal text-brand-teal font-bold">
                <SelectValue placeholder="Select Class" />
              </SelectTrigger>
              <SelectContent>
                {classes.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="bg-card border rounded-3xl p-6 shadow-sm flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="bg-brand-coral p-3 rounded-2xl text-white">
                <DollarSign className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Fine Rate</h2>
                <p className="text-muted-foreground text-sm">Rate per absence</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Input type="number" value={settings.fineRate} onChange={(e) => updateSettings({ fineRate: parseInt(e.target.value) || 0 })} className="w-24 rounded-xl h-11 text-center font-bold" />
              <span className="text-sm font-bold text-muted-foreground">BDT</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-card border rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2 text-brand-teal"><CalendarIcon className="h-4 w-4" /> Filter Range</h3>
              <div className="flex items-center gap-2">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Range Mode</Label>
                <Switch checked={isRangeMode} onCheckedChange={setIsRangeMode} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-muted-foreground">{isRangeMode ? "From" : "Month"}</label>
                <div className="flex gap-2">
                  <Select value={MONTHS[startMonth]} onValueChange={(m) => setStartMonth(MONTHS.indexOf(m))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
                  <Select value={startYear.toString()} onValueChange={(y) => setStartYear(parseInt(y))}><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>{YEARS.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              {isRangeMode && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-muted-foreground">To</label>
                  <div className="flex gap-2">
                    <Select value={MONTHS[endMonth]} onValueChange={(m) => setEndMonth(MONTHS.indexOf(m))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{MONTHS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select>
                    <Select value={endYear.toString()} onValueChange={(y) => setEndYear(parseInt(y))}><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>{YEARS.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent></Select>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card border rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold flex items-center gap-2 text-brand-teal"><Search className="h-4 w-4" /> Search Roll</h3>
            <div className="space-y-3">
              <Input placeholder="Enter Roll Number..." value={searchRoll} onChange={e => setSearchRoll(e.target.value)} className="rounded-xl h-11" />
            </div>
          </div>
        </div>

        <section className="bg-card border rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b flex flex-col md:flex-row items-center justify-between gap-4">
            <div><h3 className="text-xl font-bold">Report</h3><p className="text-sm text-muted-foreground">{activeClass?.name || 'No Class'} • {filteredData.totalOnDays} Total On Days</p></div>
            <Button onClick={handleExportPDF} className="w-full md:w-auto bg-brand-teal h-11 px-6 rounded-xl font-bold"><FileText className="h-4 w-4 mr-2" /> Download PDF</Button>
          </div>
          <div className="overflow-x-auto">
             <table className="w-full text-sm min-w-[600px]">
               <thead className="bg-muted/50">
                 <tr>
                   <th className="px-6 py-4 text-left font-bold text-muted-foreground">Roll Number</th>
                   <th className="px-6 py-4 text-center font-bold text-muted-foreground">Present</th>
                   <th className="px-6 py-4 text-center font-bold text-muted-foreground">Absent</th>
                   <th className="px-6 py-4 text-right font-bold text-muted-foreground">Fine (BDT)</th>
                 </tr>
               </thead>
               <tbody className="divide-y">
                 {filteredData.students.map((s, idx) => (
                   <tr key={`${activeClass?.id}-${s.rollNumber}-${idx}`} className="hover:bg-muted/20 transition-colors">
                     <td className="px-6 py-4 font-mono font-bold text-brand-teal">{s.rollNumber}</td>
                     <td className="px-6 py-4 text-center"><span className="px-2.5 py-1 rounded-lg bg-brand-emerald/10 text-brand-emerald text-xs font-bold">{s.presents} Days</span></td>
                     <td className="px-6 py-4 text-center"><span className={cn("px-2.5 py-1 rounded-lg text-xs font-bold", s.absences > 3 ? "bg-brand-coral/10 text-brand-coral" : "bg-muted text-muted-foreground")}>{s.absences} Days</span></td>
                     <td className="px-6 py-4 text-right font-bold">{s.fine} BDT</td>
                   </tr>
                 ))}
                 {filteredData.students.length === 0 && (
                   <tr>
                     <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground italic">No students found matching your filters.</td>
                   </tr>
                 )}
               </tbody>
             </table>
          </div>
        </section>
      </main>
    </div>
  );
}
