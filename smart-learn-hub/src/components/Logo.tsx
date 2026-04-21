import { GraduationCap } from "lucide-react";

export function Logo({ variant = "light" }: { variant?: "light" | "dark" }) {
  const text = variant === "light" ? "text-foreground" : "text-sidebar-foreground";
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[image:var(--gradient-primary)] shadow-[var(--shadow-elegant)]">
        <GraduationCap className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className={`font-display text-lg font-bold tracking-tight ${text}`}>
        Smart<span className="text-primary">LMS</span>
      </span>
    </div>
  );
}
