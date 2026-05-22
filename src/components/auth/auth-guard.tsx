"use client";

import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, signIn } = useAuth();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-teal"></div>
        <p className="mt-4 text-muted-foreground font-medium">Verifying Session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-6">
        <div className="max-w-md w-full space-y-8 bg-card p-8 rounded-3xl border shadow-xl text-center animate-in zoom-in-95 duration-500">
          <div className="bg-brand-teal w-20 h-20 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-brand-teal/20">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="white" />
              <path d="M2 17L12 22L22 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 12L12 17L22 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Welcome to Attendia</h1>
            <p className="text-muted-foreground">The most powerful attendance manager for modern educators.</p>
          </div>

          <div className="pt-4">
            <Button 
              size="lg" 
              className="w-full h-14 bg-white text-black hover:bg-neutral-100 border-2 border-neutral-200 shadow-md font-bold text-base"
              onClick={signIn}
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 mr-3" />
              Sign in with Google
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground">
            All your data is securely isolated and encrypted.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
