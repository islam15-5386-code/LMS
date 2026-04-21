import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard")({
  component: DashboardGate,
});

function DashboardGate() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
