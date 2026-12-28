import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { SidebarNav } from './SidebarNav';
import type { NavItem } from '@/config/navigation';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  navItems: NavItem[];
}

/**
 * 手機底部導航列：取 navItems 中 primary=true 的前 4 項作為主要入口，
 * 最後一格「更多」開啟 Sheet 顯示完整導覽（取代原本的漢堡選單）。
 */
export function BottomNav({ navItems }: BottomNavProps) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const primary = navItems.filter((n) => n.primary).slice(0, 4);
  const moreItems = navItems.filter((n) => !primary.includes(n));

  const isActive = (href: string) => {
    const path = href.split('?')[0];
    if (path === '/admin' || path === '/dashboard' || path === '/workshop') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t bg-card/95 backdrop-blur-md safe-area-pb">
        <div className="flex items-stretch justify-around h-14">
          {primary.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
                  active ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate max-w-[64px]">{item.title}</span>
                {item.badge ? (
                  <span className="absolute top-1 right-1/2 translate-x-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground"
            aria-label="更多選單"
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>更多</span>
          </button>
        </div>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="p-0 h-[70vh] flex flex-col bg-sidebar border-sidebar-border">
          <SheetTitle className="sr-only">導覽選單</SheetTitle>
          <SheetDescription className="sr-only">存取系統的各個模組與功能</SheetDescription>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <SidebarNav navItems={navItems} onNavClick={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
