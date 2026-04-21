import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth, type Role } from "@/lib/auth";
import { Logo } from "./Logo";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  Video,
  Settings,
  LogOut,
  Building2,
  Bell,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Toaster } from "@/components/ui/sonner";
import type { ReactNode } from "react";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
}

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "teacher", "student"] },
  { to: "/dashboard/courses", label: "Courses", icon: BookOpen, roles: ["admin", "teacher", "student"] },
  { to: "/dashboard/ai-quiz", label: "AI Quiz Generator", icon: Sparkles, roles: ["admin", "teacher"] },
  { to: "/dashboard/live", label: "Live Classes", icon: Video, roles: ["teacher", "student"] },
  { to: "/dashboard/students", label: "Students", icon: GraduationCap, roles: ["admin", "teacher"] },
  { to: "/dashboard/users", label: "Users & Roles", icon: Users, roles: ["admin"] },
  { to: "/dashboard/tenant", label: "Institute", icon: Building2, roles: ["admin"] },
  { to: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["admin", "teacher", "student"] },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { profile: rawProfile, tenant: rawTenant, primaryRole: rawPrimaryRole, signOut } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  // Easy fallback for development bypass
  const profile = rawProfile || { display_name: "Demo Admin", email: "demo@example.com", avatar_url: null };
  const tenant = rawTenant || { name: "Demo Institute", plan: "professional" };
  const primaryRole = rawPrimaryRole || "admin";

  const items = NAV.filter((n) => n.roles.includes(primaryRole as Role));

  return (
    <div className="min-h-screen bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="px-4 py-4">
          <div className="rounded-xl bg-sidebar-accent/60 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/60">
              Institute
            </p>
            <p className="mt-1 truncate text-sm font-semibold">{tenant.name}</p>
            <Badge className="mt-2 border-0 bg-sidebar-primary/20 text-sidebar-primary-foreground capitalize">
              {tenant.plan} plan
            </Badge>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => {
            const active = path === item.to || (item.to !== "/dashboard" && path.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-[var(--shadow-elegant)]"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <div className="rounded-xl bg-[image:var(--gradient-primary)] p-4 text-primary-foreground">
            <Sparkles className="h-5 w-5" />
            <p className="mt-2 text-sm font-semibold">Upgrade to Pro</p>
            <p className="mt-1 text-xs opacity-90">Unlock AI quiz generator & live classes for 500 seats.</p>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur lg:px-8">
          <div className="relative hidden flex-1 max-w-md md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search courses, students…"
              className="h-10 w-full rounded-full border bg-muted/60 pl-10 pr-4 text-sm outline-none transition-colors focus:border-primary focus:bg-background"
            />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Badge variant="outline" className="capitalize">{primaryRole}</Badge>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <Avatar className="h-9 w-9 border-2 border-primary/20">
                <AvatarFallback className="bg-[image:var(--gradient-primary)] text-primary-foreground">
                  {profile.display_name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-right md:block">
                <p className="text-sm font-semibold leading-none">{profile.display_name}</p>
                <p className="text-xs capitalize text-muted-foreground">{primaryRole}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              onClick={async () => {
                await signOut();
                navigate({ to: "/login" });
              }}
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="p-4 lg:p-8">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
