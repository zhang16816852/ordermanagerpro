import { useEffect } from 'react';
import { useTheme } from 'next-themes';

/**
 * 強制子元件使用淺色模式（不跟隨系統/使用者設定）。
 * 適用於公開分享頁面，確保列印/分享內容始終為淺色。
 */
export function ForceLightMode({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    const prev = document.documentElement.classList.contains('dark');
    document.documentElement.classList.remove('dark');
    setTheme('light');
    return () => {
      if (prev) document.documentElement.classList.add('dark');
    };
  }, [setTheme]);

  return <>{children}</>;
}