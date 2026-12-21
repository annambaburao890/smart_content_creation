import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SearchHistoryProvider } from "@/hooks/use-search-history";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import History from "./pages/History";
import { ContentGenerator } from "./pages/ContentGenerator";
import { ImageGenerator } from "./pages/ImageGenerator";
import { ContentList } from "./pages/ContentList";
import { ContentDetail } from "./pages/ContentDetail";

const queryClient = new QueryClient();

const ProtectedHistory = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center">Checking account...</div>;
  }
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <History />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <SearchHistoryProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/login" element={<Auth />} />
              <Route path="/register" element={<Auth />} />
              <Route path="/history" element={<ProtectedHistory />} />
              <Route path="/generate" element={<ContentGenerator />} />
              <Route path="/generate-image" element={<ImageGenerator />} />
              <Route path="/content" element={<ContentList />} />
              <Route path="/content/:id" element={<ContentDetail />} />
              <Route path="/chat" element={<Chat />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </SearchHistoryProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
