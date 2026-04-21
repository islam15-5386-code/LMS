import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, GraduationCap, Sparkles, Video, Users } from "lucide-react";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

interface Stats {
  courses: number;
  students: number;
  teachers: number;
  quizzes: number;
}

function DashboardHome() {
  const { profile: rawProfile, tenant: rawTenant, primaryRole: rawPrimaryRole } = useAuth();
  
  // Easy fallback for development bypass
  const profile = rawProfile || { display_name: "Demo Admin" };
  const tenant = rawTenant || { id: "test-tenant-id", name: "Demo Institute" };
  const primaryRole = rawPrimaryRole || "admin";

  const [stats, setStats] = useState<Stats>({ courses: 0, students: 0, teachers: 0, quizzes: 0 });

  useEffect(() => {
    // Demo bypass for stats to avoid breaking without DB
    if (!tenant) return;
    if (tenant.id === "test-tenant-id") {
      setStats({ courses: 5, students: 120, teachers: 4, quizzes: 10 });
      return;
    }
    (async () => {
      const [c, q, roles] = await Promise.all([
        supabase.from("courses").select("id", { count: "exact", head: true }),
        supabase.from("quizzes").select("id", { count: "exact", head: true }),
        supabase.from("user_roles").select("role"),
      ]);
      const students = roles.data?.filter((r) => r.role === "student").length ?? 0;
      const teachers = roles.data?.filter((r) => r.role === "teacher").length ?? 0;
      setStats({ courses: c.count ?? 0, quizzes: q.count ?? 0, students, teachers });
    })();
  }, [tenant]);

  // Remove the rigid check that breaks offline demo
  // if (!profile || !tenant || !primaryRole) return null;

  const cards = [
    { label: "Courses", value: String(stats.courses), icon: BookOpen },
    { label: "Students", value: String(stats.students), icon: GraduationCap },
    { label: "Teachers", value: String(stats.teachers), icon: Users },
    { label: primaryRole === "student" ? "Quizzes available" : "Quizzes created", value: String(stats.quizzes), icon: Sparkles },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Welcome back, {profile.display_name.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here's what's happening at <span className="font-semibold text-foreground">{tenant.name}</span> today.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-elegant)]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <s.icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-4 font-display text-3xl font-bold">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Quick start</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {primaryRole !== "student" && (
              <>
                <li className="flex items-start gap-3 rounded-lg border p-3">
                  <BookOpen className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-medium">Create your first course</p>
                    <p className="text-xs text-muted-foreground">Add modules, lessons, and a cover image.</p>
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-lg border p-3">
                  <Sparkles className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-medium">Generate a quiz from a PDF</p>
                    <p className="text-xs text-muted-foreground">AI builds review-ready questions in seconds.</p>
                  </div>
                </li>
              </>
            )}
            {primaryRole === "student" && (
              <li className="flex items-start gap-3 rounded-lg border p-3">
                <BookOpen className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="font-medium">Browse the catalog</p>
                  <p className="text-xs text-muted-foreground">Enroll in any course your institute publishes.</p>
                </div>
              </li>
            )}
            <li className="flex items-start gap-3 rounded-lg border p-3">
              <Video className="mt-0.5 h-4 w-4 text-primary" />
              <div>
                <p className="font-medium">Schedule a live class</p>
                <p className="text-xs text-muted-foreground">Run sessions with up to 500 participants.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border bg-[image:var(--gradient-primary)] p-6 text-primary-foreground shadow-[var(--shadow-elegant)]">
          <Sparkles className="h-8 w-8" />
          <h3 className="mt-4 font-display text-xl font-semibold">AI Quiz Generator</h3>
          <p className="mt-2 text-sm opacity-90">
            Upload any PDF — get review-ready questions in under a minute.
          </p>
          <a
            href="/dashboard/ai-quiz"
            className="mt-6 inline-block w-full rounded-full bg-background/20 px-4 py-2.5 text-center text-sm font-semibold backdrop-blur transition-colors hover:bg-background/30"
          >
            Generate quiz
          </a>
        </div>
      </div>
    </div>
  );
}
