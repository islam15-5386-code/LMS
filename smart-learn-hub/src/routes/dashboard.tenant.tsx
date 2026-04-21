import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Building2, Palette, Globe, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/dashboard/tenant")({
  component: TenantPage,
});

function TenantPage() {
  const { tenant, refresh, roles } = useAuth();
  const isAdmin = roles.includes("admin");
  const [form, setForm] = useState({ name: "", slug: "", primary_color: "#4B49EC" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tenant) {
      setForm({ name: tenant.name, slug: tenant.slug, primary_color: tenant.primary_color });
    }
  }, [tenant]);

  if (!tenant) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error("Only admins can update institute settings");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("tenants")
      .update({ name: form.name.trim(), slug: form.slug.trim().toLowerCase(), primary_color: form.primary_color })
      .eq("id", tenant.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Institute updated");
      await refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Institute settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">White-label your tenant and manage your subscription.</p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)] lg:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold">Branding</h2>
              <p className="text-xs text-muted-foreground">Logo and colors shown to your students.</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Institute name</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={!isAdmin} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Subdomain</Label>
              <div className="flex">
                <Input id="slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="rounded-r-none" disabled={!isAdmin} />
                <span className="inline-flex items-center rounded-r-md border border-l-0 bg-muted px-3 text-sm text-muted-foreground">
                  .smartlms.io
                </span>
              </div>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="color">Primary color</Label>
              <div className="flex items-center gap-3">
                <input
                  id="color"
                  type="color"
                  value={form.primary_color}
                  onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  disabled={!isAdmin}
                  className="h-10 w-16 cursor-pointer rounded-md border bg-background"
                />
                <Input value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} disabled={!isAdmin} className="max-w-[160px] font-mono" />
              </div>
            </div>
          </div>

          <Button type="submit" disabled={saving || !isAdmin} className="mt-6 rounded-full bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
            {saving ? "Saving…" : "Save changes"}
          </Button>
          {!isAdmin && <p className="mt-2 text-xs text-muted-foreground">Admin-only.</p>}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Building2 className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-semibold">Subscription</h2>
            </div>
            <p className="mt-4 text-xs uppercase tracking-wider text-muted-foreground">Current plan</p>
            <p className="mt-1 font-display text-2xl font-bold capitalize">{tenant.plan}</p>
            <p className="text-sm text-muted-foreground">$349 / month · 500 seats</p>
            <Button type="button" variant="outline" className="mt-4 w-full rounded-full">Manage billing</Button>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-success/10 text-success">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="font-display text-lg font-semibold">Security</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Globe className="h-3.5 w-3.5 text-success" /> Tenant isolation: <span className="font-medium text-foreground">RLS enforced</span></li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Data encryption: <span className="font-medium text-foreground">AES-256</span></li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Backups: <span className="font-medium text-foreground">automatic</span></li>
            </ul>
          </div>
        </div>
      </form>
    </div>
  );
}
