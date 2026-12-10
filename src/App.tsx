import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/hooks/useAuth";
import { AppRoutes } from "./routes";
import { CacheGate } from "@/components/CacheGate";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 預設 30 秒內視為新鮮，避免重複 refetch；各 hook 可依需求覆寫
      staleTime: 30_000,
      // 快取保留 5 分鐘（未被使用的 query）
      gcTime: 5 * 60 * 1000,
      // 視窗重新聚焦時不自動 refetch（減少不必要的網路請求）
      refetchOnWindowFocus: false,
      // 網路重新連線時 refetch
      refetchOnReconnect: true,
      // 失敗時重試 1 次
      retry: 1,
    },
    mutations: {
      // mutation 失敗不自動重試
      retry: 0,
    },
  },
});

const App = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthProvider>
            {/* 公開頁面不等 ERP 離線快取；其餘路徑維持原本的載入 gate。
                放在 BrowserRouter 內是因為 CacheGate 需要 useLocation。 */}
            <CacheGate>
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
            </CacheGate>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
