import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth, type Role } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Users as UsersIcon } from "lucide-react";

export const Route = createFileRoute("/dashboard/users")({
  component: UsersPage,
});

interface MemberRow {
  id: string;
  email: string;
  display_name: string;
  roles: Role[];
}

const roleStyles: Record<Role, string> = {
  admin: "bg-primary/10 text-primary",
  teacher: "bg-accent text-accent-foreground",
  student: "bg-muted text-muted-foreground",
};

function UsersPage() {
  const { roles: myRoles, profile } = useAuth();
  const isAdmin = myRoles.includes("admin");
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [{ data: profs }, { data: rolesData }] = await Promise.all([
      supabase.from("profiles").select("id, email, display_name"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const rolesByUser = new Map<string, Role[]>();
    rolesData?.forEach((r) => {
      const existing = rolesByUser.get(r.user_id) ?? [];
      rolesByUser.set(r.user_id, [...existing, r.role as Role]);
    });
    setMembers((profs ?? []).map((p) => ({ ...p, roles: rolesByUser.get(p.id) ?? [] })));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const setRole = async (userId: string, role: Role) => {
    if (!isAdmin || !profile) return;
    // Remove existing roles, set the new one (single primary role)
    await supabase.from("user_roles").delete().eq("user_id", userId);
    const { error } = await supabase.from("user_roles").insert({
      user_id: userId,
      tenant_id: profile.tenant_id,
      role,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Role updated");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Users & Roles</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin ? "Manage who has access to your institute." : "View members of your institute."}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Loading members…</div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center">
            <UsersIcon className="mx-auto h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">No members yet</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-6 py-3 text-left font-medium">User</th>
                <th className="px-6 py-3 text-left font-medium">Role</th>
                {isAdmin && <th className="px-6 py-3 text-right font-medium">Change role</th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {members.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[image:var(--gradient-primary)] text-xs font-semibold text-primary-foreground">
                        {u.display_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{u.display_name}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                      {u.roles.map((r) => (
                        <Badge key={r} className={`border-0 capitalize ${roleStyles[r]}`}>{r}</Badge>
                      ))}
                    </div>
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 text-right">
                      {u.id === profile?.id ? (
                        <span className="text-xs text-muted-foreground">(you)</span>
                      ) : (
                        <div className="inline-flex gap-1">
                          {(["admin", "teacher", "student"] as Role[]).map((r) => (
                            <Button
                              key={r}
                              size="sm"
                              variant={u.roles.includes(r) ? "default" : "outline"}
                              className="h-7 rounded-full px-3 text-xs capitalize"
                              onClick={() => setRole(u.id, r)}
                              disabled={u.roles.includes(r)}
                            >
                              {r}
                            </Button>
                          ))}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
