import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import {
  Sparkles,
  BookOpen,
  Video,
  ShieldCheck,
  Users,
  BarChart3,
  Check,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmartLMS — Multi-tenant Learning Platform for Modern Educators" },
      {
        name: "description",
        content:
          "White-labeled LMS for institutes, corporate training, and tutors. AI-generated quizzes, live classrooms, and analytics.",
      },
      { property: "og:title", content: "SmartLMS — Multi-tenant Learning Platform" },
      {
        property: "og:description",
        content: "White-labeled LMS with AI quizzes, live classes, and tenant isolation.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground">Features</a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground">Pricing</a>
            <a href="#about" className="text-sm font-medium text-muted-foreground hover:text-foreground">About</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" asChild>
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild className="rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
              <Link to="/signup">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[image:var(--gradient-soft)] opacity-60" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-1.5 text-xs font-medium text-primary backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              AI-powered assessments included
            </div>
            <h1 className="font-display text-5xl font-bold tracking-tight text-foreground lg:text-7xl">
              The all-in-one LMS for{" "}
              <span className="bg-[image:var(--gradient-primary)] bg-clip-text text-transparent">
                modern educators
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
              Launch white-labeled courses, generate quizzes from any PDF, and run live classrooms for
              500 students — all from one tenant-isolated platform.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 rounded-full bg-[image:var(--gradient-primary)] px-8 shadow-[var(--shadow-elegant)]">
                <Link to="/signup">
                  Start your institute <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 rounded-full px-8">
                <Link to="/login">View demo dashboard</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No credit card required · 14-day Pro trial</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">Features</p>
          <h2 className="mt-2 font-display text-4xl font-bold tracking-tight">
            Everything an institute needs
          </h2>
        </div>
        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Sparkles, title: "AI Quiz Generator", desc: "Upload a PDF, get 20 MCQs in 60 seconds." },
            { icon: Video, title: "Live Classrooms", desc: "WebRTC video for up to 500 participants." },
            { icon: BookOpen, title: "Course Authoring", desc: "Modules, lessons, video lectures, resources." },
            { icon: ShieldCheck, title: "Tenant Isolation", desc: "Row-level security. Your data stays yours." },
            { icon: Users, title: "RBAC Built-in", desc: "Admin, teacher, student roles out of the box." },
            { icon: BarChart3, title: "Compliance Reports", desc: "Track completion, scores, and engagement." },
          ].map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-elegant)]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-[image:var(--gradient-primary)] group-hover:text-primary-foreground">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-muted/40 py-20">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Pricing</p>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight">Simple, transparent</h2>
          </div>
          <div className="mt-16 grid gap-6 lg:grid-cols-3">
            {[
              { name: "Starter", price: 49, seats: "Up to 50 students", features: ["Course authoring", "Basic quizzes", "Email support"] },
              { name: "Growth", price: 149, seats: "Up to 250 students", features: ["Everything in Starter", "AI quiz generator", "Live classes (100)", "White-label subdomain"], featured: true },
              { name: "Professional", price: 349, seats: "Up to 500 students", features: ["Everything in Growth", "Live classes (500)", "Compliance reports", "Priority support", "API access"] },
            ].map((p) => (
              <div
                key={p.name}
                className={`rounded-2xl border bg-card p-8 ${
                  p.featured
                    ? "border-primary shadow-[var(--shadow-elegant)] ring-2 ring-primary/20"
                    : "shadow-[var(--shadow-card)]"
                }`}
              >
                {p.featured && (
                  <div className="mb-4 inline-block rounded-full bg-[image:var(--gradient-primary)] px-3 py-1 text-xs font-semibold text-primary-foreground">
                    Most popular
                  </div>
                )}
                <h3 className="font-display text-2xl font-bold">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.seats}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-bold">${p.price}</span>
                  <span className="text-muted-foreground">/mo</span>
                </div>
                <Button
                  asChild
                  className={`mt-6 w-full rounded-full ${
                    p.featured ? "bg-[image:var(--gradient-primary)]" : ""
                  }`}
                  variant={p.featured ? "default" : "outline"}
                >
                  <Link to="/signup">Get started</Link>
                </Button>
                <ul className="mt-8 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 md:flex-row lg:px-8">
          <Logo />
          <p className="text-sm text-muted-foreground">© 2026 SmartLMS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
