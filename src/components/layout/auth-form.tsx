"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function Field({ id, label, error, ...props }: React.ComponentProps<"input"> & { id: string; label: string; error?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className="h-11 bg-paper" {...props} />
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function FormMessage({ tone = "error", children }: { tone?: "error" | "info"; children: React.ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={tone === "error" ? "rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" : "rounded-lg bg-sand/60 px-3 py-2 text-sm text-charcoal"}>
      {children}
    </p>
  );
}
