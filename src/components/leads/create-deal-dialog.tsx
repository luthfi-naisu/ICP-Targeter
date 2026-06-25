"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createDeal } from "@/lib/actions/leads";

export function CreateDealDialog({
  companies,
}: {
  companies: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [companyId, setCompanyId] = useState("");

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4 mr-1" /> Deal
      </Button>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!companyId) return;
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const amount = form.get("amount") as string;
    await createDeal({
      name: form.get("name") as string,
      company_id: companyId,
      amount: amount ? parseFloat(amount) : undefined,
      stage: "lead",
    });
    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 rounded-lg border p-3 bg-muted/30">
      <div className="space-y-1">
        <Label className="text-xs">Deal Name *</Label>
        <Input name="name" required className="h-8 w-44" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Company *</Label>
        <Select value={companyId} onValueChange={setCompanyId} required>
          <SelectTrigger className="h-8 w-40">
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Amount</Label>
        <Input name="amount" type="number" className="h-8 w-32" />
      </div>
      <Button type="submit" size="sm" disabled={loading || !companyId}>
        {loading ? "Saving..." : "Add"}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </form>
  );
}
