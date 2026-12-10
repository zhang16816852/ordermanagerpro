import { Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { DocumentTitleSync } from "@/components/layout/DocumentTitleSync";
import { lazy, Suspense } from "react";
const StorefrontPage = lazy(() => import("@/storefront/StorefrontPage"));
const ShopPage = lazy(() => import("@/pages/shop/ShopPage"));
const ShopProductDetailPage = lazy(() => import("@/pages/shop/ShopProductDetailPage"));

import { adminRoutes } from "./admin";
import { storeRoutes } from "./store";
import { sharedRoutes } from "./shared";
import { workshopRoutes } from "./workshop";
const MarketPage = lazy(() => import("@/pages/market/index"));
const MarketDetailPage = lazy(() => import("@/pages/market/detail"));

const PageFallback = () => <div className="flex items-center justify-center min-h-[50vh] text-muted-foreground">載入中...</div>;

export function AppRoutes() {
    return (
        <>
            <DocumentTitleSync />
            <Routes>
            {/* 公開首頁：所有訪客（含未登入）都看得到，不做 redirect */}
            <Route
                path="/"
                element={
                    <PublicLayout>
                        <Suspense fallback={<PageFallback />}>
                            <StorefrontPage />
                        </Suspense>
                    </PublicLayout>
                }
            />

            {/* 公開商品目錄（純目錄，不下單） */}
            <Route
                path="/shop"
                element={
                    <PublicLayout>
                        <Suspense fallback={<PageFallback />}>
                            <ShopPage />
                        </Suspense>
                    </PublicLayout>
                }
            />
            <Route
                path="/shop/:productId"
                element={
                    <PublicLayout>
                        <Suspense fallback={<PageFallback />}>
                            <ShopProductDetailPage />
                        </Suspense>
                    </PublicLayout>
                }
            />

            {/* 公開但使用 Layout 的路由 (如：媒合市場) */}
            <Route
                path="/market"
                element={
                    <AppLayout>
                        <Suspense fallback={<PageFallback />}>
                            <MarketPage />
                        </Suspense>
                    </AppLayout>
                }
            />
            <Route
                path="/market/:id"
                element={
                    <AppLayout>
                        <Suspense fallback={<PageFallback />}>
                            <MarketDetailPage />
                        </Suspense>
                    </AppLayout>
                }
            />

            {/* 公開與共享路由 (無需 Layout) */}
            {sharedRoutes.map((route) => (
                <Route key={route.path} path={route.path} element={route.element} />
            ))}

            {/* 後台路由 (需登入 + Layout) */}
            {adminRoutes.map((route) => (
                <Route
                    key={route.path}
                    path={route.path}
                    element={
                        <ProtectedRoute requireAdmin>
                            <AppLayout>{route.element}</AppLayout>
                        </ProtectedRoute>
                    }
                />
            ))}

            {/* FixEngineer 維修工作台路由 (需 fixengineer 身分 + Layout) */}
            {workshopRoutes.map((route) => (
                <Route
                    key={route.path}
                    path={route.path}
                    element={
                        <ProtectedRoute requireFixEngineer>
                            <AppLayout>{route.element}</AppLayout>
                        </ProtectedRoute>
                    }
                />
            ))}

            {/* 門市路由 (需登入 + Layout) */}
            {storeRoutes.map((route) => (
                <Route
                    key={route.path}
                    path={route.path}
                    element={
                        <ProtectedRoute>
                            <AppLayout>{route.element}</AppLayout>
                        </ProtectedRoute>
                    }
                />
            ))}
        </Routes>
        </>
    );
}
