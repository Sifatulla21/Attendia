"use client";

import { useState, useRef, useEffect } from 'react';
import { Header } from '@/components/layout/header';
import { NavBar } from '@/components/layout/nav-bar';
import { useAttendance } from '@/context/attendance-context';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Smartphone, Download, Upload, Database, Clock } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export default function SettingsPage() {
  const { settings, updateSettings, triggerManualBackup, importData } = useAttendance();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  
  const [isRestoreConfirmOpen, setIsRestoreConfirmOpen] = useState(false);
  const [pendingRestoreData, setPendingRestoreData] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setPendingRestoreData(event.target?.result as string);
      setIsRestoreConfirmOpen(true);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const confirmRestore = () => {
    if (!pendingRestoreData) return;
    if (importData(pendingRestoreData)) {
      toast({ title: "Restore Successful", description: "All data has been replaced with the backup." });
    } else {
      toast({ title: "Restore Failed", variant: "destructive", description: "The file format was invalid." });
    }
    setPendingRestoreData(null);
    setIsRestoreConfirmOpen(false);
  };

  return (
    <div className="flex flex-col min-h-screen pb-20 md:pb-0 md:pl-20">
      <Header />
      <NavBar />
      
      <main className="flex-1 container mx-auto p-4 md:p-8 space-y-6 max-w-2xl">
        <section className="bg-card border rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="text-lg font-bold flex items-center gap-2"><Smartphone className="h-5 w-5 text-brand-teal" /> Preferences</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-dashed">
              <div className="space-y-0.5">
                <Label className="text-base font-bold">Vibration</Label>
                <p className="text-xs text-muted-foreground">Vibrate on marking present</p>
              </div>
              <Switch 
                checked={settings.vibrationEnabled} 
                onCheckedChange={(v) => updateSettings({ vibrationEnabled: v })}
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-dashed">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Label className="text-base font-bold">Auto-Backup</Label>
                </div>
                <p className="text-xs text-muted-foreground">Automatically download a JSON backup every Friday at 7:00 AM</p>
              </div>
              <Switch 
                checked={settings.autoBackupEnabled} 
                onCheckedChange={(v) => updateSettings({ autoBackupEnabled: v })}
              />
            </div>
          </div>
        </section>

        <section className="bg-card border rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="text-lg font-bold flex items-center gap-2"><Database className="h-5 w-5 text-brand-teal" /> Manual Data Control</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              onClick={() => {
                triggerManualBackup();
                toast({ title: "Backup Triggered", description: "Downloading dated JSON file..." });
              }}
              className="h-14 rounded-2xl border-brand-teal text-brand-teal hover:bg-brand-teal/10 font-bold"
            >
              <Download className="h-5 w-5 mr-2" /> Manual Backup
            </Button>
            
            <div className="relative">
              <input 
                type="file" 
                accept=".json,application/json" 
                onChange={onFileSelect}
                ref={fileInputRef}
                className="hidden"
              />
              <Button 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-14 rounded-2xl border-brand-amber text-brand-amber hover:bg-brand-amber/10 font-bold"
              >
                <Upload className="h-5 w-5 mr-2" /> Manual Restore
              </Button>
            </div>
          </div>
          
          <div className="p-4 bg-muted/30 rounded-2xl border border-dashed flex items-start gap-3">
             <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
             <div className="space-y-1">
               <p className="text-xs font-bold text-muted-foreground uppercase">Last Backup Download</p>
               <p className="text-sm font-medium">
                 {mounted ? (settings.lastBackupDate === new Date(0).toISOString() ? 'Never' : new Date(settings.lastBackupDate).toLocaleString()) : 'Loading...'}
               </p>
             </div>
          </div>
        </section>
      </main>

      <AlertDialog open={isRestoreConfirmOpen} onOpenChange={setIsRestoreConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace All Data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will overwrite all current attendance records and classes with the content of the selected file. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPendingRestoreData(null)} className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRestore} className="bg-brand-amber text-white rounded-xl">Confirm Restore</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
