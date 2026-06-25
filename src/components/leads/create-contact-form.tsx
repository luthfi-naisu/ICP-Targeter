"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createContact } from "@/lib/actions/leads";

export function CreateContactForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Add Contact
      </Button>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    await createContact({
      company_id: companyId,
      full_name: form.get("full_name") as string,
      title: (form.get("title") as string) || undefined,
      email: (form.get("email") as string) || undefined,
      linkedin_url: (form.get("linkedin_url") as string) || undefined,
    });
    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end border rounded-lg p-3 bg-muted/30">
      <div className="space-y-1">
        <Label className="text-xs">Full Name *</Label>
        <Input name="full_name" required className="h-8" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Title</Label>
        <Input name="title" className="h-8" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Email</Label>
        <Input name="email" type="email" className="h-8" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">LinkedIn URL</Label>
        <Input name="linkedin_url" className="h-8" />
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? "Saving..." : "Save Contact"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
