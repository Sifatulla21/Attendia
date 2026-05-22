"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, History, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export function NavBar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'History', href: '/history', icon: History },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full h-16 bg-background border-t md:top-16 md:bottom-auto md:left-0 md:h-full md:w-20 md:border-t-0 md:border-r flex md:flex-col items-center justify-around md:justify-start md:pt-8 gap-4 px-4 md:px-0">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex flex-col md:w-12 md:h-12 items-center justify-center gap-1 text-xs transition-colors rounded-xl",
              isActive 
                ? "text-brand-teal bg-brand-teal/10 font-bold" 
                : "text-muted-foreground hover:text-brand-teal hover:bg-brand-teal/5"
            )}
          >
            <Icon className={cn("h-6 w-6", isActive && "stroke-[2.5px]")} />
            <span className="md:hidden">{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
