import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useAuth, type Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Start your institute — SmartLMS" }] }),
  component: SignupPage,
});

function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    tenantName: "",
    role: "admin" as Role,
  });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await signUp(form);
      toast.success("Institute created! Signing you in…");
      // Wait for auth state propagation
      setTimeout(() => navigate({ to: "/dashboard" }), 400);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-up failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <Logo />
          <h1 className="mt-8 font-display text-3xl font-bold">Create your institute</h1>
          <p className="mt-2 text-sm text-muted-foreground">14-day Pro trial · No credit card required.</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tenantName">Institute name</Label>
              <Input
                id="tenantName"
                value={form.tenantName}
                onChange={(e) => setForm({ ...form, tenantName: e.target.value })}
                required
                placeholder="Bright Future Academy"
              />
              <p className="text-xs text-muted-foreground">
                Your subdomain: <span className="font-mono text-primary">{(form.tenantName.toLowerCase().replace(/\s+/g, "-") || "your-name")}.smartlms.io</span>
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
            </div>
            <div className="space-y-2">
              <Label>Sign up as</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["admin", "teacher", "student"] as Role[]).map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => setForm({ ...form, role: r })}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium capitalize transition-all ${
                      form.role === r ? "border-primary bg-primary/10 text-primary" : "hover:border-primary/40"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]"
            >
              {loading ? "Creating…" : "Create institute"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-[image:var(--gradient-hero)] lg:block">
        <div className="absolute inset-0 flex flex-col justify-center p-12 text-primary-foreground">
          <h2 className="font-display text-4xl font-bold leading-tight">
            Launch your white-labeled LMS in minutes.
          </h2>
          <ul className="mt-8 space-y-3 text-primary-foreground/90">
            <li>✓ Custom subdomain & branding</li>
            <li>✓ AI quiz & essay grading</li>
            <li>✓ Live classes (up to 500)</li>
            <li>✓ Multi-tenant isolation by default</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
