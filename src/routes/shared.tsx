import { lazy, Suspense } from "react";
import { Route } from "react-router-dom";
import { ForceLightMode } from "@/components/shared/ForceLightMode";

const Auth = lazy(() => import("@/pages/Auth"));
const AcceptInvite = lazy(() => import("@/pages/AcceptInvite"));
const SharedOrder = lazy(() => import("@/pages/share/SharedOrder"));
const SharedSales = lazy(() => import("@/pages/share/SharedSales"));
const SharedConsignment = lazy(() => import("@/pages/share/SharedConsignment"));
const SharedCustomerStatement = lazy(() => import("@/pages/share/SharedCustomerStatement"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const PageFallback = () => <div className="flex items-center justify-center min-h-[50vh] text-muted-foreground">載入中...</div>;

export const sharedRoutes = [
    { path: "/auth", element: <Suspense fallback={<PageFallback />}><Auth /></Suspense> },
    { path: "/invite/:token", element: <Suspense fallback={<PageFallback />}><AcceptInvite /></Suspense> },
    { path: "/share/order/:orderId", element: <ForceLightMode><Suspense fallback={<PageFallback />}><SharedOrder /></Suspense></ForceLightMode> },
    { path: "/share/sale/:salesNoteId", element: <ForceLightMode><Suspense fallback={<PageFallback />}><SharedSales /></Suspense></ForceLightMode> },
    { path: "/share/consignment/:consignmentId", element: <ForceLightMode><Suspense fallback={<PageFallback />}><SharedConsignment /></Suspense></ForceLightMode> },
    { path: "/share/statement/:statementId", element: <ForceLightMode><Suspense fallback={<PageFallback />}><SharedCustomerStatement /></Suspense></ForceLightMode> },
    { path: "*", element: <Suspense fallback={<PageFallback />}><NotFound /></Suspense> },
];
