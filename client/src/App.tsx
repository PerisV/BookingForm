import { Switch, Route, useRoute } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import AdminLayout from "@/components/admin-layout";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import ProgramsPage from "@/pages/programs";
import SchedulePage from "@/pages/schedule";
import SessionDetailPage from "@/pages/session-detail";
import CheckoutSuccessPage from "@/pages/checkout-success";
import CheckoutCancelPage from "@/pages/checkout-cancel";
import BookingLookupPage from "@/pages/booking-lookup";
import PrivacyPage from "@/pages/privacy";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminSessionsPage from "@/pages/admin/sessions";
import SessionRosterPage from "@/pages/admin/session-roster";
import AdminBookingsPage from "@/pages/admin/bookings";
import AdminCustomersPage from "@/pages/admin/customers";
import AdminProgramsPage from "@/pages/admin/programs";
import CookieConsent from "@/components/cookie-consent";

function AdminPages() {
  return (
    <AdminLayout>
      <Switch>
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/sessions" component={AdminSessionsPage} />
        <Route path="/admin/sessions/:id" component={SessionRosterPage} />
        <Route path="/admin/programs" component={AdminProgramsPage} />
        <Route path="/admin/bookings" component={AdminBookingsPage} />
        <Route path="/admin/customers" component={AdminCustomersPage} />
        <Route component={NotFound} />
      </Switch>
    </AdminLayout>
  );
}

function AppContent() {
  const [isAdmin] = useRoute("/admin/*?");

  if (isAdmin) {
    return (
      <>
        <Navbar />
        <AdminPages />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-4rem-16rem)]">
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/programs" component={ProgramsPage} />
          <Route path="/schedule" component={SchedulePage} />
          <Route path="/session/:id" component={SessionDetailPage} />
          <Route path="/checkout/success" component={CheckoutSuccessPage} />
          <Route path="/checkout/cancel" component={CheckoutCancelPage} />
          <Route path="/booking" component={BookingLookupPage} />
          <Route path="/privacy" component={PrivacyPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <Footer />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppContent />
        <CookieConsent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
