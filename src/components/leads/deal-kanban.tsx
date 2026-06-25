"use client";

import { useEffect, useState, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { updateDealStage } from "@/lib/actions/leads";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreateDealDialog } from "@/components/leads/create-deal-dialog";
import { CreateCompanyDialog } from "@/components/leads/create-company-dialog";
import { formatCurrency } from "@/lib/utils";
import {
  DEAL_STAGES,
  DEAL_STAGE_LABELS,
  DEAL_STAGE_COLORS,
  type Deal,
  type DealStage,
} from "@/types/database";
import { GripVertical, Plus } from "lucide-react";

function SortableDealCard({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: deal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="mb-2 cursor-grab active:cursor-grabbing">
        <CardContent className="p-3">
          <div className="flex items-start gap-2">
            <button {...attributes} {...listeners} className="mt-0.5 text-muted-foreground">
              <GripVertical className="h-4 w-4" />
            </button>
            <div className="flex-1 min-w-0">
              <Link href={`/leads/deals/${deal.id}`} className="font-medium text-sm hover:underline block truncate">
                {deal.name}
              </Link>
              <p className="text-xs text-muted-foreground truncate">
                {(deal.company as { name?: string })?.name ?? "—"}
              </p>
              {deal.amount != null && (
                <p className="text-xs font-medium mt-1">{formatCurrency(deal.amount)}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DealCardOverlay({ deal }: { deal: Deal }) {
  return (
    <Card className="w-64 shadow-lg rotate-2">
      <CardContent className="p-3">
        <p className="font-medium text-sm">{deal.name}</p>
        <p className="text-xs text-muted-foreground">
          {(deal.company as { name?: string })?.name}
        </p>
      </CardContent>
    </Card>
  );
}

function KanbanColumn({
  stage,
  deals,
}: {
  stage: DealStage;
  deals: Deal[];
}) {
  return (
    <div className="flex-shrink-0 w-72">
      <div className="flex items-center justify-between mb-3">
        <Badge className={DEAL_STAGE_COLORS[stage]}>{DEAL_STAGE_LABELS[stage]}</Badge>
        <span className="text-xs text-muted-foreground">{deals.length}</span>
      </div>
      <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div className="min-h-[200px] rounded-lg bg-muted/40 p-2">
          {deals.map((deal) => (
            <SortableDealCard key={deal.id} deal={deal} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

export function DealKanban({ initialDeals }: { initialDeals: Deal[] }) {
  const [deals, setDeals] = useState(initialDeals);
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const refreshDeals = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .schema("crm")
      .from("deals")
      .select("*, company:companies(name)")
      .order("created_at", { ascending: false });
    if (data) setDeals(data as Deal[]);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("deals-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "crm", table: "deals" },
        () => refreshDeals()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshDeals]);

  function handleDragStart(event: DragStartEvent) {
    const deal = deals.find((d) => d.id === event.active.id);
    setActiveDeal(deal ?? null);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over) return;

    const dealId = active.id as string;
    const overId = over.id as string;

    let targetStage: DealStage | null = null;
    if (DEAL_STAGES.includes(overId as DealStage)) {
      targetStage = overId as DealStage;
    } else {
      const overDeal = deals.find((d) => d.id === overId);
      if (overDeal) targetStage = overDeal.stage;
    }

    if (!targetStage) return;

    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.stage === targetStage) return;

    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, stage: targetStage! } : d))
    );

    await updateDealStage(dealId, targetStage);
  }

  const dealsByStage = DEAL_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = deals.filter((d) => d.stage === stage);
      return acc;
    },
    {} as Record<DealStage, Deal[]>
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {DEAL_STAGES.map((stage) => (
          <div key={stage} id={stage} data-stage={stage}>
            <KanbanColumn stage={stage} deals={dealsByStage[stage]} />
          </div>
        ))}
      </div>
      <DragOverlay>{activeDeal ? <DealCardOverlay deal={activeDeal} /> : null}</DragOverlay>
    </DndContext>
  );
}

export function LeadsPageClient({
  deals,
  companies,
}: {
  deals: Deal[];
  companies: Array<{ id: string; name: string; industry: string | null; icp_score: number }>;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Leads Management</h1>
          <p className="text-muted-foreground mt-1">Pipeline & prospect database</p>
        </div>
        <div className="flex gap-2">
          <CreateCompanyDialog />
          <CreateDealDialog companies={companies} />
        </div>
      </div>

      <Tabs defaultValue="kanban">
        <TabsList>
          <TabsTrigger value="kanban">Kanban</TabsTrigger>
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="companies">Companies</TabsTrigger>
        </TabsList>

        <TabsContent value="kanban" className="mt-4">
          <DealKanban initialDeals={deals} />
        </TabsContent>

        <TabsContent value="table" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-3 text-left font-medium">Deal</th>
                      <th className="p-3 text-left font-medium">Company</th>
                      <th className="p-3 text-left font-medium">Stage</th>
                      <th className="p-3 text-left font-medium">Amount</th>
                      <th className="p-3 text-left font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deals.map((deal) => (
                      <tr key={deal.id} className="border-b hover:bg-muted/30">
                        <td className="p-3">
                          <Link href={`/leads/deals/${deal.id}`} className="font-medium hover:underline">
                            {deal.name}
                          </Link>
                        </td>
                        <td className="p-3 text-muted-foreground">
                          {(deal.company as { name?: string })?.name ?? "—"}
                        </td>
                        <td className="p-3">
                          <Badge className={DEAL_STAGE_COLORS[deal.stage]}>
                            {DEAL_STAGE_LABELS[deal.stage]}
                          </Badge>
                        </td>
                        <td className="p-3">{formatCurrency(deal.amount)}</td>
                        <td className="p-3">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/leads/deals/${deal.id}`}>View</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="companies" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <Link key={company.id} href={`/leads/companies/${company.id}`}>
                <Card className="hover:bg-accent/50 transition-colors">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{company.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{company.industry ?? "—"}</p>
                    <p className="text-xs mt-1">ICP Score: {company.icp_score}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
