import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ArrowLeft, Play, Plus, Video, FileText, Sparkles, Trash2, Pencil, Users, Clock, CheckCircle2,
} from "lucide-react";

export const Route = createFileRoute("/dashboard/courses/$courseId")({
  component: CourseDetail,
});

interface Course {
  id: string;
  title: string;
  description: string | null;
  published: boolean;
}
interface ModuleRow {
  id: string;
  title: string;
  position: number;
}
interface LessonRow {
  id: string;
  module_id: string;
  title: string;
  type: "video" | "reading" | "quiz";
  duration_min: number;
  position: number;
  video_url: string | null;
  content: string | null;
}

const typeStyles = {
  video: { icon: Video, color: "text-primary bg-primary/10" },
  reading: { icon: FileText, color: "text-amber-600 bg-amber-500/10" },
  quiz: { icon: Sparkles, color: "text-emerald-600 bg-emerald-500/10" },
};

function CourseDetail() {
  const { courseId } = Route.useParams();
  const { profile, roles } = useAuth();
  const canManage = roles.includes("admin") || roles.includes("teacher");
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // create lesson dialog
  const [open, setOpen] = useState(false);
  const [targetModuleId, setTargetModuleId] = useState<string>("");
  const [form, setForm] = useState<{ title: string; type: "video" | "reading" | "quiz"; duration_min: number; content: string }>({
    title: "", type: "video", duration_min: 10, content: "",
  });

  // create module dialog
  const [moduleOpen, setModuleOpen] = useState(false);
  const [moduleTitle, setModuleTitle] = useState("");

  const load = async () => {
    setLoading(true);
    const [{ data: c }, { data: m }, { data: l }] = await Promise.all([
      supabase.from("courses").select("id, title, description, published").eq("id", courseId).maybeSingle(),
      supabase.from("modules").select("id, title, position").eq("course_id", courseId).order("position"),
      supabase.from("lessons").select("id, module_id, title, type, duration_min, position, video_url, content").order("position"),
    ]);
    setCourse(c as Course | null);
    setModules((m ?? []) as ModuleRow[]);
    const courseLessons = (l ?? []).filter((x) => (m ?? []).some((mm) => mm.id === x.module_id)) as LessonRow[];
    setLessons(courseLessons);
    if (courseLessons.length && !selectedLessonId) setSelectedLessonId(courseLessons[0].id);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const createModule = async () => {
    if (!profile || !moduleTitle.trim()) return;
    const { error } = await supabase.from("modules").insert({
      tenant_id: profile.tenant_id,
      course_id: courseId,
      title: moduleTitle.trim(),
      position: modules.length,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Module added");
      setModuleTitle("");
      setModuleOpen(false);
      await load();
    }
  };

  const openCreateLesson = (moduleId: string) => {
    setTargetModuleId(moduleId);
    setForm({ title: "", type: "video", duration_min: 10, content: "" });
    setOpen(true);
  };

  const createLesson = async () => {
    if (!profile || !form.title.trim() || !targetModuleId) return;
    const moduleLessons = lessons.filter((l) => l.module_id === targetModuleId);
    const { error } = await supabase.from("lessons").insert({
      tenant_id: profile.tenant_id,
      module_id: targetModuleId,
      title: form.title.trim(),
      type: form.type,
      duration_min: form.duration_min,
      content: form.content.trim() || null,
      position: moduleLessons.length,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Lesson created");
      setOpen(false);
      await load();
    }
  };

  const deleteLesson = async (id: string) => {
    const { error } = await supabase.from("lessons").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Lesson deleted");
      await load();
    }
  };

  const togglePublish = async () => {
    if (!course) return;
    const { error } = await supabase.from("courses").update({ published: !course.published }).eq("id", course.id);
    if (error) toast.error(error.message);
    else {
      toast.success(course.published ? "Unpublished" : "Published");
      await load();
    }
  };

  if (loading) return <div className="p-12 text-center text-sm text-muted-foreground">Loading course…</div>;
  if (!course) return <div className="p-12 text-center text-sm text-muted-foreground">Course not found</div>;

  const totalLessons = lessons.length;
  const selectedLesson = lessons.find((l) => l.id === selectedLessonId) ?? lessons[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/dashboard/courses" className="inline-flex items-center gap-1 hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Courses
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{course.title}</span>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-card)]">
        <div className="bg-[image:var(--gradient-hero)] p-6 text-primary-foreground sm:p-8">
          <Badge className="border-0 bg-white/20 text-primary-foreground backdrop-blur capitalize">
            {course.published ? "Published" : "Draft"}
          </Badge>
          <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{course.title}</h1>
          {course.description && <p className="mt-2 max-w-2xl text-primary-foreground/85">{course.description}</p>}
          <div className="mt-5 flex flex-wrap gap-5 text-sm">
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> 0 students</span>
            <span className="flex items-center gap-1.5"><Video className="h-4 w-4" /> {totalLessons} lessons</span>
            <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {modules.length} modules</span>
          </div>
          {canManage && (
            <Button onClick={togglePublish} variant="secondary" size="sm" className="mt-5 rounded-full">
              <CheckCircle2 className="mr-2 h-4 w-4" /> {course.published ? "Unpublish" : "Publish course"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <div className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-card)]">
            <div className="relative aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
              <div className="absolute inset-0 flex items-center justify-center">
                <button type="button" className="group flex h-20 w-20 items-center justify-center rounded-full bg-white/10 backdrop-blur transition-all hover:scale-110 hover:bg-white/20" aria-label="Play lesson">
                  <Play className="h-8 w-8 fill-white text-white transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
              {selectedLesson && (
                <>
                  <div className="absolute bottom-4 left-4 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                    {selectedLesson.duration_min} min
                  </div>
                  <div className="absolute right-4 top-4 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur capitalize">
                    {selectedLesson.type}
                  </div>
                </>
              )}
            </div>
            <div className="p-6">
              <h2 className="font-display text-xl font-semibold">{selectedLesson?.title ?? "No lesson selected"}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {selectedLesson?.content ?? "Add a lesson to start building your curriculum."}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">Curriculum</h3>
            {canManage && (
              <Button size="sm" variant="outline" className="rounded-full" onClick={() => setModuleOpen(true)}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Module
              </Button>
            )}
          </div>

          {modules.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">No modules yet.</p>
              {canManage && (
                <Button size="sm" onClick={() => setModuleOpen(true)} className="mt-3 rounded-full bg-[image:var(--gradient-primary)]">
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Add first module
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((mod) => {
                const moduleLessons = lessons.filter((l) => l.module_id === mod.id);
                return (
                  <div key={mod.id} className="rounded-2xl border bg-card shadow-[var(--shadow-card)]">
                    <div className="flex items-center justify-between border-b p-4">
                      <div>
                        <p className="font-display text-sm font-semibold">{mod.title}</p>
                        <p className="text-xs text-muted-foreground">{moduleLessons.length} lessons</p>
                      </div>
                      {canManage && (
                        <Button size="sm" variant="ghost" className="h-8 rounded-full" onClick={() => openCreateLesson(mod.id)}>
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                    {moduleLessons.length > 0 && (
                      <ul className="divide-y">
                        {moduleLessons.map((lesson) => {
                          const TypeIcon = typeStyles[lesson.type].icon;
                          const active = lesson.id === selectedLessonId;
                          return (
                            <li key={lesson.id}>
                              <div className={`group flex items-center gap-3 px-4 py-3 transition-colors ${active ? "bg-accent/50" : "hover:bg-muted/50"}`}>
                                <button type="button" onClick={() => setSelectedLessonId(lesson.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${typeStyles[lesson.type].color}`}>
                                    <TypeIcon className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className={`truncate text-sm ${active ? "font-semibold text-primary" : "font-medium"}`}>{lesson.title}</p>
                                    <p className="text-xs text-muted-foreground">{lesson.duration_min} min · {lesson.type}</p>
                                  </div>
                                </button>
                                {canManage && (
                                  <button type="button" onClick={() => deleteLesson(lesson.id)} className="opacity-0 transition-opacity group-hover:opacity-100" aria-label="Delete lesson">
                                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Create lesson</DialogTitle>
            <DialogDescription>
              Add a new lesson to <span className="font-semibold text-foreground">{modules.find((m) => m.id === targetModuleId)?.title}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="lesson-title">Lesson title</Label>
              <Input id="lesson-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Introduction to gradient descent" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Lesson type</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["video", "reading", "quiz"] as const).map((t) => {
                    const Icon = typeStyles[t].icon;
                    return (
                      <button type="button" key={t} onClick={() => setForm({ ...form, type: t })}
                        className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-xs font-medium capitalize transition-all ${form.type === t ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/40"}`}>
                        <Icon className="h-4 w-4" /> {t}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lesson-duration">Duration (minutes)</Label>
                <Input id="lesson-duration" type="number" min={1} value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: Number(e.target.value) })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lesson-content">Content / description</Label>
              <Textarea id="lesson-content" rows={3} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="What will students learn?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancel</Button>
            <Button onClick={createLesson} disabled={!form.title.trim()} className="rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
              <Plus className="mr-2 h-4 w-4" /> Create lesson
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={moduleOpen} onOpenChange={setModuleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Add module</DialogTitle>
            <DialogDescription>Modules group lessons together.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Label htmlFor="mod-title">Module title</Label>
            <Input id="mod-title" className="mt-2" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} placeholder="e.g. Foundations" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModuleOpen(false)} className="rounded-full">Cancel</Button>
            <Button onClick={createModule} disabled={!moduleTitle.trim()} className="rounded-full bg-[image:var(--gradient-primary)]">
              <Plus className="mr-2 h-4 w-4" /> Add module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
