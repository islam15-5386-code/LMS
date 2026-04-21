import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, BookOpen, Users, Sparkles } from "lucide-react";

export const Route = createFileRoute("/dashboard/courses")({
  component: CoursesPage,
});

interface Course {
  id: string;
  title: string;
  description: string | null;
  published: boolean;
  created_at: string;
}

const GRADIENTS = [
  "from-violet-500 to-fuchsia-500",
  "from-blue-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-indigo-500 to-purple-500",
];

function CoursesPage() {
  const { profile, roles } = useAuth();
  const canManage = roles.includes("admin") || roles.includes("teacher");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("courses")
      .select("id, title, description, published, created_at")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setCourses((data ?? []) as Course[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    if (!profile || !form.title.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("courses").insert({
      tenant_id: profile.tenant_id,
      created_by: profile.id,
      title: form.title.trim(),
      description: form.description.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Course created");
      setOpen(false);
      setForm({ title: "", description: "" });
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Courses</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {canManage ? "Manage your course catalog." : "Browse and enroll in courses."}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setOpen(true)} className="rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
            <Plus className="mr-2 h-4 w-4" /> New course
          </Button>
        )}
      </div>

      {loading ? (
        <div className="rounded-2xl border bg-card p-12 text-center text-sm text-muted-foreground">Loading…</div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border bg-card p-12 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
            <BookOpen className="h-7 w-7" />
          </div>
          <p className="mt-4 font-display text-lg font-semibold">No courses yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {canManage ? "Create your first course to get started." : "Your institute hasn't published any courses yet."}
          </p>
          {canManage && (
            <Button onClick={() => setOpen(true)} className="mt-6 rounded-full bg-[image:var(--gradient-primary)]">
              <Plus className="mr-2 h-4 w-4" /> Create course
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => (
            <Link
              key={c.id}
              to="/dashboard/courses/$courseId"
              params={{ courseId: c.id }}
              className="group overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-card)] transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-elegant)]"
            >
              <div className={`relative h-32 bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]}`}>
                <BookOpen className="absolute right-4 top-4 h-8 w-8 text-white/40" />
                {!c.published && (
                  <span className="absolute left-3 top-3 rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                    Draft
                  </span>
                )}
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold leading-tight group-hover:text-primary">
                  {c.title}
                </h3>
                {c.description && <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>}
                <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" /> 0</span>
                  <span className="flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> {c.published ? "Live" : "Draft"}</span>
                </div>
                <div className="mt-4 inline-flex items-center text-sm font-semibold text-primary">
                  Open course →
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Create course</DialogTitle>
            <DialogDescription>Set up a new course. You can add modules and lessons next.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="title">Course title</Label>
              <Input id="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Machine Learning 101" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will students learn?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancel</Button>
            <Button onClick={create} disabled={saving || !form.title.trim()} className="rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
              {saving ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
