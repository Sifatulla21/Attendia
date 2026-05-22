import type {Metadata} from 'next';
import './globals.css';
import { AttendanceProvider } from '@/context/attendance-context';
import { Toaster } from '@/components/ui/toaster';

export const metadata: Metadata = {
  title: 'Attendia - Student Attendance Manager',
  description: 'A modern, professional student attendance management application.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-background text-foreground min-h-screen">
        <AttendanceProvider>
          {children}
          <Toaster />
        </AttendanceProvider>
      </body>
    </html>
  );
}
