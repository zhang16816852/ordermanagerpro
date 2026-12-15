import { useEffect } from 'react';

/**
 * 強制子元件使用淺色模式（不跟隨系統/使用者設定）。
 * 適用於公開分享頁面，確保列印/分享內容始終為淺色。
 * 僅操作 DOM class，不寫入 next-themes 的持久化偏好，避免改變使用者主題設定。
 */
export function ForceLightMode({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains('dark');
    root.classList.remove('dark');
    return () => {
      if (wasDark) root.classList.add('dark');
    };
  }, []);

  return <>{children}</>;
}
