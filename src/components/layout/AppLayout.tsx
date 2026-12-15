import { ReactNode, useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStoreDraft } from '@/store/useOrderDraftStore';
import { useLayoutPreference } from '@/store/useLayoutPreference';
import { cn } from '@/lib/utils';
import { performGlobalDataSync } from '@/utils/versionCheck';
import {
  adminNavItems,
  buildStoreNavItems,
  visitorNavItems,
  repNavItems,
  fixengineerNavItems,
} from '@/config/navigation';
import { DesktopSidebar } from './DesktopSidebar';
import { DesktopHeader } from './DesktopHeader';
import { MobileHeader } from './MobileHeader';
import { BottomNav } from './BottomNav';
import { PageHeaderProvider, usePageHeader } from './PageHeaderContext';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <PageHeaderProvider>
      <AppLayoutContent>{children}</AppLayoutContent>
    </PageHeaderProvider>
  );
}

function AppLayoutContent({ children }: AppLayoutProps) {
  const { pageHeader } = usePageHeader();
  const { user, isAdmin, isRep, isFixEngineer, storeId: currentStoreId, storeRoles, isAuthReady } = useAuth();
  const layoutPreference = useLayoutPreference((s) => s.preference);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved ? JSON.parse(saved) : false;
  });
  const [hovered, setHovered] = useState(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isExpanded = !collapsed || hovered;

  const handleSidebarMouseEnter = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHovered(true);
  };

  const handleSidebarMouseLeave = () => {
    hoverTimerRef.current = setTimeout(() => {
      setHovered(false);
      hoverTimerRef.current = null;
    }, 200);
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', JSON.stringify(next));
      return next;
    });
    setHovered(false);
  };

  useEffect(() => {
    if (isAuthReady) {
      performGlobalDataSync();
    }
  }, [isAuthReady]);

  const storeId = currentStoreId || storeRoles?.[0]?.store_id;
  const { totalItems: totalCartItems } = useStoreDraft(storeId);

  const navItems = useMemo(() => {
    if (!user) return visitorNavItems;
    if (isFixEngineer) return fixengineerNavItems;
    if (isAdmin) return adminNavItems;
    if (isRep) return repNavItems;
    return buildStoreNavItems(totalCartItems);
  }, [user, isAdmin, isRep, isFixEngineer, totalCartItems]);

  const forceMobile = layoutPreference === 'mobile';

  return (
    <div
      className="min-h-screen bg-background"
      data-layout={layoutPreference}
    >
      <DesktopSidebar
        navItems={navItems}
        isExpanded={isExpanded}
        onMouseEnter={handleSidebarMouseEnter}
        onMouseLeave={handleSidebarMouseLeave}
      />

      <DesktopHeader isExpanded={isExpanded} onToggleCollapse={toggleCollapsed} pageHeader={pageHeader} />

      <MobileHeader
        navItems={navItems}
        sidebarOpen={false}
        onSidebarOpenChange={() => {}}
        pageHeader={pageHeader}
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg"
      >
        跳至主要內容
      </a>
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          'md:pt-14 min-w-0 transition-[padding] duration-200 pb-16 md:pb-0',
          isExpanded ? 'md:pl-64' : 'md:pl-16'
        )}
      >
        <div className={cn('w-full px-4 py-6', forceMobile && 'max-w-[430px] mx-auto')}>
          {children}
        </div>
      </main>

      <BottomNav navItems={navItems} />
    </div>
  );
}
