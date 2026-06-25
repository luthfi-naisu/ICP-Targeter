"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCompany } from "@/lib/actions/leads";

export function CreateCompanyDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" /> Company
      </Button>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    await createCompany({
      name: form.get("name") as string,
      domain: (form.get("domain") as string) || undefined,
      industry: (form.get("industry") as string) || undefined,
      location: (form.get("location") as string) || undefined,
    });
    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 rounded-lg border p-3 bg-muted/30">
      <div className="space-y-1">
        <Label className="text-xs">Name *</Label>
        <Input name="name" required className="h-8 w-40" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Domain</Label>
        <Input name="domain" placeholder="example.com" className="h-8 w-36" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Industry</Label>
        <Input name="industry" className="h-8 w-32" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Location</Label>
        <Input name="location" className="h-8 w-32" />
      </div>
      <Button type="submit" size="sm" disabled={loading}>
        {loading ? "Saving..." : "Add"}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}
