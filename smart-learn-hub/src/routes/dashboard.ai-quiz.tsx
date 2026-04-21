import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Sparkles, Upload, FileText, Trash2, Pencil, Check, X, CheckCircle2, RefreshCw, Send, Loader2,
} from "lucide-react";

export const Route = createFileRoute("/dashboard/ai-quiz")({
  component: AIQuizPage,
});

type QuestionType = "mcq" | "true_false";

interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  correct_index: number;
}

const typeLabel: Record<QuestionType, string> = {
  mcq: "Multiple choice",
  true_false: "True / False",
};
const typeColor: Record<QuestionType, string> = {
  mcq: "bg-primary/10 text-primary",
  true_false: "bg-emerald-500/10 text-emerald-600",
};

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  let text = "";
  const maxPages = Math.min(pdf.numPages, 30);
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => ("str" in it ? it.str : "")).join(" ") + "\n\n";
  }
  return text.trim();
}

function AIQuizPage() {
  const { profile } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [count, setCount] = useState(10);
  const [types, setTypes] = useState<Record<QuestionType, boolean>>({ mcq: true, true_false: true });
  const [generating, setGenerating] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishedQuizId, setPublishedQuizId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const enabledTypes = (Object.keys(types) as QuestionType[]).filter((t) => types[t]);

  const handleFile = (f: File | null) => {
    if (f && f.type === "application/pdf") setFile(f);
    else if (f) toast.error("Please upload a PDF file");
  };

  const generate = async () => {
    if (!file) return;
    setGenerating(true);
    setPublishedQuizId(null);
    try {
      const text = await extractPdfText(file);
      if (text.length < 100) {
        toast.error("Could not extract enough text from PDF");
        setGenerating(false);
        return;
      }
      const { data, error } = await supabase.functions.invoke("generate-quiz", {
        body: { sourceText: text, questionCount: count, types: enabledTypes },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const generated: Question[] = (data.questions ?? []).map((q: Omit<Question, "id">) => ({
        ...q,
        id: "q_" + Math.random().toString(36).slice(2, 8),
      }));
      setQuestions(generated);
      toast.success(`Generated ${generated.length} questions`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate quiz";
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setEditPrompt(q.prompt);
  };
  const saveEdit = () => {
    setQuestions((prev) => prev.map((q) => (q.id === editingId ? { ...q, prompt: editPrompt } : q)));
    setEditingId(null);
  };
  const remove = (id: string) => setQuestions((prev) => prev.filter((q) => q.id !== id));

  const publish = async () => {
    if (!profile || questions.length === 0) return;
    setPublishing(true);
    const { data: quiz, error: quizErr } = await supabase
      .from("quizzes")
      .insert({
        tenant_id: profile.tenant_id,
        created_by: profile.id,
        title: file?.name.replace(/\.pdf$/i, "") ?? "Untitled quiz",
        source_filename: file?.name ?? null,
        published: true,
      })
      .select()
      .single();
    if (quizErr || !quiz) {
      setPublishing(false);
      toast.error(quizErr?.message ?? "Publish failed");
      return;
    }
    const { error: qErr } = await supabase.from("quiz_questions").insert(
      questions.map((q, i) => ({
        tenant_id: profile.tenant_id,
        quiz_id: quiz.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        correct_index: q.correct_index,
        position: i,
      })),
    );
    setPublishing(false);
    if (qErr) toast.error(qErr.message);
    else {
      setPublishedQuizId(quiz.id);
      toast.success("Quiz published");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> AI-powered
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold">AI Quiz Generator</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a PDF, choose your settings, and generate a ready-to-publish quiz in seconds.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-lg font-semibold">1. Source material</h2>
            <p className="mt-1 text-xs text-muted-foreground">PDF, max ~25 MB.</p>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0] ?? null); }}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-4 cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-all ${
                dragOver ? "border-primary bg-primary/5" : file ? "border-success/40 bg-success/5" : "border-border hover:border-primary/40 hover:bg-muted/40"
              }`}
            >
              <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
              {file ? (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 text-success">
                    <FileText className="h-6 w-6" />
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB · click to replace</p>
                </>
              ) : (
                <>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-semibold">Drop a PDF here</p>
                  <p className="text-xs text-muted-foreground">or click to browse</p>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-lg font-semibold">2. Quiz settings</h2>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="count">Number of questions</Label>
                <span className="font-display text-lg font-bold text-primary">{count}</span>
              </div>
              <input id="count" type="range" min={5} max={20} step={1} value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary" />
              <div className="flex justify-between text-xs text-muted-foreground"><span>5</span><span>20</span></div>
            </div>

            <div className="mt-6 space-y-2">
              <Label>Question types</Label>
              <div className="space-y-2">
                {(Object.keys(typeLabel) as QuestionType[]).map((t) => (
                  <label key={t} className={`flex cursor-pointer items-center justify-between rounded-lg border p-3 transition-all ${types[t] ? "border-primary bg-primary/5" : "hover:border-primary/40"}`}>
                    <span className="text-sm font-medium">{typeLabel[t]}</span>
                    <input type="checkbox" checked={types[t]}
                      onChange={(e) => setTypes({ ...types, [t]: e.target.checked })}
                      className="h-4 w-4 cursor-pointer accent-primary" />
                  </label>
                ))}
              </div>
            </div>

            <Button onClick={generate} disabled={!file || generating || enabledTypes.length === 0}
              className="mt-6 h-11 w-full rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
              {generating ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating…</>)
                : (<><Sparkles className="mr-2 h-4 w-4" /> Generate {count} questions</>)}
            </Button>
            {!file && <p className="mt-2 text-center text-xs text-muted-foreground">Upload a PDF to enable</p>}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">3. Review & publish</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {questions.length > 0 ? `${questions.length} questions · edit before publishing` : "Your generated questions will appear here"}
                </p>
              </div>
              {questions.length > 0 && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="rounded-full" onClick={generate} disabled={generating}>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Regenerate
                  </Button>
                  <Button size="sm" onClick={publish} disabled={publishing || !!publishedQuizId}
                    className="rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
                    {publishing ? (<><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Publishing…</>)
                      : (<><Send className="mr-1.5 h-3.5 w-3.5" /> Publish quiz</>)}
                  </Button>
                </div>
              )}
            </div>

            {publishedQuizId && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div>
                  <p className="font-semibold text-foreground">Quiz published</p>
                  <p className="text-xs text-muted-foreground">Saved to your tenant. Available to enrolled students.</p>
                </div>
              </div>
            )}

            <div className="mt-6">
              {generating ? (
                <div className="space-y-3">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="animate-pulse rounded-xl border bg-muted/40 p-4">
                      <div className="h-3 w-1/4 rounded bg-muted" />
                      <div className="mt-3 h-4 w-3/4 rounded bg-muted" />
                      <div className="mt-2 h-4 w-1/2 rounded bg-muted" />
                    </div>
                  ))}
                </div>
              ) : questions.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-16 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold">No questions yet</p>
                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                    Upload a PDF and click generate. AI will extract key concepts and create review-ready questions.
                  </p>
                </div>
              ) : (
                <ol className="space-y-3">
                  {questions.map((q, i) => (
                    <li key={q.id} className="group rounded-xl border bg-card p-4 transition-all hover:border-primary/30">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold">{i + 1}</span>
                          <div>
                            <Badge className={`border-0 ${typeColor[q.type]}`}>{typeLabel[q.type]}</Badge>
                            {editingId === q.id ? (
                              <Textarea value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} rows={2} className="mt-2" autoFocus />
                            ) : (
                              <p className="mt-2 text-sm font-medium">{q.prompt}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          {editingId === q.id ? (
                            <>
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={saveEdit}>
                                <Check className="h-4 w-4 text-success" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setEditingId(null)}>
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(q)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 hover:text-destructive" onClick={() => remove(q.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>

                      <ul className="mt-3 space-y-1.5 pl-10">
                        {q.options.map((opt, oi) => (
                          <li key={oi} className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${oi === q.correct_index ? "bg-success/10 font-medium text-success" : "text-muted-foreground"}`}>
                            <span className={`flex h-4 w-4 items-center justify-center rounded-full border text-[10px] ${oi === q.correct_index ? "border-success bg-success text-white" : "border-muted-foreground/30"}`}>
                              {String.fromCharCode(65 + oi)}
                            </span>
                            {opt}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
