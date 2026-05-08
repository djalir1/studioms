import { NavLink, Outlet, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useStudio } from "@/hooks/useStudio";
import { useState, useEffect } from "react";
import {
  LayoutDashboard, CalendarDays, BookOpen, Users, CreditCard,
  ScrollText, FileBarChart, Briefcase, LogOut, Camera, Settings as SettingsIcon, Menu, Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const nav = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/clients", icon: Users, label: "Clients" },
  { to: "/bookings", icon: BookOpen, label: "Bookings" },
  { to: "/calendar", icon: CalendarDays, label: "Calendar" },
  { to: "/payments", icon: CreditCard, label: "Payments" },
  { to: "/external", icon: Briefcase, label: "Staff Management" },
  { to: "/logs", icon: ScrollText, label: "History & Logs" },
  { to: "/reports", icon: FileBarChart, label: "Reports" },
  { to: "/settings", icon: SettingsIcon, label: "Settings" },
];

const SidebarBody = ({ studioName, email, onSignOut, onNavigate }: any) => (
  <div className="flex flex-col h-full bg-sidebar">
    <div className="p-5 border-b border-sidebar-border">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
          <Camera className="w-5 h-5 text-primary-foreground" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sidebar-foreground truncate">{studioName || "Studio OS"}</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Management</div>
        </div>
      </div>
    </div>
    <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
      {nav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) => cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
            isActive
              ? "bg-primary/10 text-primary"
              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}
        >
          <item.icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </NavLink>
      ))}
    </nav>
    <div className="p-3 border-t border-sidebar-border">
      <div className="px-3 py-2 mb-2">
        <div className="text-xs text-muted-foreground truncate">{email}</div>
      </div>
      <Button 
        variant="ghost" 
        size="sm" 
        className="w-full justify-start text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive" 
        onClick={onSignOut}
      >
        <LogOut className="w-4 h-4 mr-2" /> Sign out
      </Button>
    </div>
  </div>
);

const AppLayout = () => {
  const { user, loading, signOut } = useAuth();
  const { studioName } = useStudio();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // Add a small delay to ensure auth state is settled before redirecting
  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => setIsReady(true), 100);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  // Show loading screen while auth is initializing
  if (loading || (!isReady && user)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">Initializing session...</p>
      </div>
    );
  }

  // Final check: if we are ready and still have no user, redirect
  if (isReady && !user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen flex bg-background w-full">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 border-r border-sidebar-border flex-col fixed h-screen z-30">
        <SidebarBody studioName={studioName} email={user?.email} onSignOut={signOut} />
      </aside>

      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">
        {/* Mobile / tablet top bar */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between gap-3 h-14 px-4 border-b border-border bg-background/95 backdrop-blur">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 bg-sidebar border-sidebar-border">
              <SidebarBody
                studioName={studioName}
                email={user?.email}
                onSignOut={signOut}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="font-semibold truncate">{studioName || "Studio OS"}</div>
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;