import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useParams } from "react-router-dom";
import { Backdrop } from "@/components/Backdrop";
import Index from "./pages/Index";
import PrivacyPage from "./pages/PrivacyPage";
import AccountPage from "./pages/AccountPage";
import AuthPage from "./pages/AuthPage";
import AdminPage from "./pages/AdminPage";
import LiveScorePage from "./pages/LiveScorePage";
import TVDashboard from "./pages/TVDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function LiveScoreWrapper() {
  const { matchId } = useParams<{ matchId: string }>();
  return <LiveScorePage matchId={matchId || ''} />;
}

function TVDashboardWrapper() {
  const { matchId } = useParams<{ matchId: string }>();
  return <TVDashboard matchId={matchId || ''} />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      {/* At the top, so a message never covers the scoring buttons. */}
      <Sonner position="top-center" duration={2500} />
      <BrowserRouter>
        <Backdrop />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/live/:matchId" element={<LiveScoreWrapper />} />
          <Route path="/tv/:matchId" element={<TVDashboardWrapper />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
