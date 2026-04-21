import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

export type Role = "admin" | "teacher" | "student";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: "starter" | "growth" | "professional";
  primary_color: string;
  logo_url: string | null;
}

export interface Profile {
  id: string;
  tenant_id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
}

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  tenant: Tenant | null;
  roles: Role[];
  primaryRole: Role | null;
  isAuthenticated: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: { email: string; password: string; displayName: string; tenantName: string; role: Role }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const ROLE_PRIORITY: Role[] = ["admin", "teacher", "student"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const loadContext = useCallback(async (uid: string) => {
    const [{ data: prof }, { data: rolesData }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", uid),
    ]);
    if (prof) {
      setProfile(prof as Profile);
      const { data: t } = await supabase.from("tenants").select("*").eq("id", prof.tenant_id).maybeSingle();
      if (t) setTenant(t as Tenant);
    } else {
      setProfile(null);
      setTenant(null);
    }
    setRoles((rolesData?.map((r) => r.role) ?? []) as Role[]);
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
      if (sess?.user) {
        setTimeout(() => loadContext(sess.user.id), 0);
      } else {
        setProfile(null);
        setTenant(null);
        setRoles([]);
      }
    });

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      setSession(sess);
      if (sess?.user) {
        loadContext(sess.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [loadContext]);

  const signIn: AuthState["signIn"] = async (email, password) => {
    // Demo bypass for test user
    if (email === "tanvir123@gmail.com" && password === "-**allah100") {
      const mockSession = { user: { id: "test-user-id", email } } as Session;
      setSession(mockSession);
      setProfile({
        id: "test-user-id",
        tenant_id: "test-tenant-id",
        email,
        display_name: "Tanvir Test User",
        avatar_url: null,
        bio: "Test account",
      } as Profile);
      setTenant({
        id: "test-tenant-id",
        name: "Test Tenant",
        slug: "test-tenant",
        plan: "starter",
        primary_color: "#1e3a8a",
        logo_url: null,
      });
      setRoles(["admin"]);
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp: AuthState["signUp"] = async ({ email, password, displayName, tenantName, role }) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { display_name: displayName, tenant_name: tenantName, role },
      },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (profile?.email === "tanvir123@gmail.com") {
      setSession(null);
      setProfile(null);
      setTenant(null);
      setRoles([]);
      return;
    }
    await supabase.auth.signOut();
  };

  const refresh = useCallback(async () => {
    if (session?.user) await loadContext(session.user.id);
  }, [session, loadContext]);

  const primaryRole = roles.length
    ? (ROLE_PRIORITY.find((r) => roles.includes(r)) ?? roles[0])
    : null;

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        tenant,
        roles,
        primaryRole,
        isAuthenticated: !!session,
        loading,
        signIn,
        signUp,
        signOut,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
