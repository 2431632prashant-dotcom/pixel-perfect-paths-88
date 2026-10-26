import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Copy, RefreshCw, Trash2, Plus, X, Utensils, Download, Sparkles, Lightbulb } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { LazyTripMap } from "@/components/LazyTripMap";
import { TripTools } from "@/components/TripTools";
import { downloadItinerary } from "@/lib/itinerary-download";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saveOffline, getOffline } from "@/lib/offline";
import { suggestItinerary } from "@/lib/ai.functions";
import { DESTINATIONS } from "@/lib/destinations";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { getTrip, type Trip } from "@/lib/trips";
import { attractionById, attractionsFor, type Category } from "@/lib/destinations";
import {
  budgetSuggestions, estimateBudget, generateItinerary, inr, scheduleDay, tripDays,
  type Accommodation, type DayPlan, type Transport,
} from "@/lib/planner";

export const Route = createFileRoute("/_authenticated/trips/$id")({
  head: () => ({ meta: [{ title: "Trip itinerary — Yatra" }, { name: "description", content: "Your day-wise itinerary, packing checklist, expenses and budget." }, { property: "og:title", content: "Trip itinerary — Yatra" }, { property: "og:description", content: "Plan your days, track spending and prepare your packing list with Yatra." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: TripPage,
});

function TripPage() {
  const { id } = Route.useParams();
  const { data: trip, isLoading, error } = useQuery({
    queryKey: ["trip", id],
    retry: false,
    queryFn: async () => {
      try { return await getTrip(id); } catch (e) {
        const off = await getOffline(id); if (off) return off as Trip; throw e;
      }
    },
  });
  if (isLoading) return <main className="mx-auto max-w-6xl px-4 py-10"><Skeleton className="h-96 rounded-2xl" /></main>;
  if (error || !trip) return <main className="mx-auto max-w-6xl px-4 py-10 text-destructive">Trip not found or couldn't be loaded.</main>;
  return <TripView key={trip.id} trip={trip} />;
}

function TripView({ trip }: { trip: Trip }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<DayPlan[]>(trip.itinerary);
  const [notes, setNotes] = useState(trip.notes);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setPlan(trip.itinerary); setNotes(trip.notes); }, [trip]);

  const days = tripDays(trip.departure_date, trip.return_date);
  const budget = estimateBudget({
    budget: Number(trip.budget), travellers: trip.travellers, days,
    accommodation: trip.accommodation as Accommodation, transport: trip.transport as Transport, itinerary: plan,
  });
  const tips = budgetSuggestions(budget, trip.accommodation as Accommodation, trip.transport as Transport);
  const used = new Set(plan.flatMap((d) => d.activities.map((a) => a.attractionId)));
  const unused = attractionsFor(trip.destination).filter((a) => !used.has(a.id));

  const dest = DESTINATIONS.find((d) => d.name === trip.destination);
  const [aiTips, setAiTips] = useState<string[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const suggest = useServerFn(suggestItinerary);
  async function aiIdeas() {
    setAiBusy(true);
    try {
      const r = await suggest({ data: { tripId: trip.id } });
      if (r.error) { toast.error(r.error); return; }
      if (r.days.length) update(plan.map((d) => { const s = r.days.find((x) => x.day === d.day); return s ? rebuild(d, s.attractionIds) : d; }));
      setAiTips(r.tips); toast.success("AI ideas applied — review and save if you like them");
    } catch { toast.error("AI suggestions are unavailable right now."); } finally { setAiBusy(false); }
  }
  async function keepOffline() {
    try { const fresh = await getTrip(trip.id); await saveOffline({ ...fresh, itinerary: plan, notes }); toast.success("Saved on this device"); }
    catch { toast.error("Couldn't save on this device."); }
  }

  const update = (next: DayPlan[]) => { setPlan(next); setDirty(true); };
  const rebuild = (day: DayPlan, ids: string[]): DayPlan => ({
    ...day,
    activities: scheduleDay(ids.flatMap((i) => { const attraction = attractionById(i); return attraction ? [attraction] : []; }), trip.travellers),
  });
  const idsOf = (d: DayPlan) => d.activities.map((a) => a.attractionId).filter((x): x is string => !!x);

  function move(di: number, ai: number, dir: -1 | 1) {
    const day = plan[di]; if (!day) return;
    const ids = idsOf(day); const j = ai + dir;
    const x = ids[ai], y = ids[j];
    if (x === undefined || y === undefined) return;
    ids[ai] = y; ids[j] = x;
    update(plan.map((d, i) => (i === di ? rebuild(d, ids) : d)));
  }
  const remove = (di: number, id: string) => update(plan.map((d, i) => (i === di ? rebuild(d, idsOf(d).filter((x) => x !== id)) : d)));
  const add = (di: number, id: string) => update(plan.map((d, i) => (i === di ? rebuild(d, [...idsOf(d), id]) : d)));
  function regenerateDay(di: number) {
    const others = new Set(plan.filter((_, i) => i !== di).flatMap(idsOf));
    const pool = attractionsFor(trip.destination).filter((a) => !others.has(a.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    update(plan.map((d, i) => (i === di ? rebuild(d, pool.map((p) => p.id)) : d)));
  }
  function regenerateAll() {
    update(generateItinerary({ destination: trip.destination, departure: trip.departure_date, ret: trip.return_date, travellers: trip.travellers, interests: trip.interests as Category[] }));
  }

  async function save() {
    const { error } = await supabase.from("trips").update({ itinerary: plan as never, notes: notes.slice(0, 5000) }).eq("id", trip.id);
    if (error) { toast.error("Couldn't save changes."); return; }
    setDirty(false); toast.success("Trip saved");
    qc.invalidateQueries({ queryKey: ["trip", trip.id] });
  }
  async function duplicate() {
    const fresh = await getTrip(trip.id);
    const { id: _id, created_at: _c, updated_at: _u, user_id: _uid, ...rest } = fresh;
    const { data, error } = await supabase.from("trips").insert({ ...rest, expenses: [], itinerary: plan as never, notes }).select("id").single();
    if (error) { toast.error("Couldn't duplicate trip."); return; }
    toast.success("Trip duplicated");
    qc.invalidateQueries({ queryKey: ["trips"] });
    navigate({ to: "/trips/$id", params: { id: data.id } });
  }
  async function del() {
    const { error } = await supabase.from("trips").delete().eq("id", trip.id);
    if (error) { toast.error("Couldn't delete trip."); return; }
    qc.invalidateQueries({ queryKey: ["trips"] });
    toast.success("Trip deleted");
    navigate({ to: "/dashboard" });
  }

  const rows: [string, number][] = [
    ["Transport (round trip)", budget.transport], ["Accommodation", budget.accommodation], ["Food", budget.food],
    ["Local travel", budget.localTravel], ["Attraction fees", budget.attractions], ["Shopping", budget.shopping], ["Miscellaneous (10%)", budget.misc],
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{trip.starting_location} → {trip.destination} · {days} day(s) · {trip.travellers} traveller(s)</p>
          <h1 className="text-4xl font-semibold">{trip.destination} itinerary</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => downloadItinerary(trip, plan, notes)}><Download className="h-4 w-4" />Download PDF</Button>
          <Button variant="outline" size="sm" onClick={aiIdeas} disabled={aiBusy}><Sparkles className="h-4 w-4" />{aiBusy ? "Thinking…" : "AI ideas"}</Button>
          <Button variant="outline" size="sm" onClick={keepOffline}><Download className="h-4 w-4" />Save offline</Button>
          <Button variant="outline" size="sm" onClick={regenerateAll}><RefreshCw className="h-4 w-4" />Regenerate</Button>
          <Button variant="outline" size="sm" onClick={duplicate}><Copy className="h-4 w-4" />Duplicate</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline" size="sm"><Trash2 className="h-4 w-4" />Delete</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>Delete this trip?</AlertDialogTitle><AlertDialogDescription>This can't be undone.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={del}>Delete</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button variant="hero" size="sm" onClick={save} disabled={!dirty}>{dirty ? "Save changes" : "Saved"}</Button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Tabs defaultValue="itinerary">
            <TabsList className="mb-6"><TabsTrigger value="itinerary">Itinerary</TabsTrigger><TabsTrigger value="tools">Packing & expenses</TabsTrigger></TabsList>
            <TabsContent value="tools"><TripTools key={trip.id} trip={trip} /></TabsContent>
            <TabsContent value="itinerary" className="space-y-6">
          {dest && <LazyTripMap lat={dest.lat} lng={dest.lng} label={dest.name} />}
          {aiTips.length > 0 && (
            <section className="rounded-2xl border bg-card p-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="h-4 w-4 text-primary" />AI tips</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{aiTips.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}
          {plan.map((d, di) => (
            <section key={d.day} className="rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-primary">Day {d.day}</p>
                  <h2 className="text-xl font-semibold">{new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</h2>
                </div>
                <Button size="sm" variant="ghost" onClick={() => regenerateDay(di)}><RefreshCw className="h-4 w-4" />Regenerate day</Button>
              </div>
              <ol className="mt-4 space-y-2">
                {d.activities.map((a) => {
                  const at = a.attractionId ? attractionById(a.attractionId) : null;
                  const idx = a.attractionId ? idsOf(d).indexOf(a.attractionId) : -1;
                  return (
                    <li key={a.title + a.start} className={`flex items-start gap-3 rounded-xl p-3 ${at ? "bg-muted" : "border border-dashed"}`}>
                      <span className="w-12 shrink-0 font-mono text-sm text-muted-foreground">{a.start}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 font-medium">{!at && <Utensils className="h-4 w-4 text-primary" />}{a.title}</p>
                        {at && <p className="text-sm text-muted-foreground">{at.description} · ~{a.hours}h · {a.cost ? `${inr(a.cost)} est.` : "free"}</p>}
                      </div>
                      {at && (
                        <div className="flex shrink-0">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(di, idx, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(di, idx, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => remove(di, at.id)} aria-label="Remove"><X className="h-3.5 w-3.5" /></Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              {unused.length > 0 && (
                <div className="mt-3 flex items-center gap-2">
                  <Plus className="h-4 w-4 text-muted-foreground" />
                  <select className="h-8 rounded-md border bg-background px-2 text-sm" value="" onChange={(e) => e.target.value && add(di, e.target.value)}>
                    <option value="">Add attraction…</option>
                    {unused.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              )}
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Lightbulb className="h-4 w-4 shrink-0 text-primary" />{d.tip}</p>
            </section>
          ))}
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <section className="rounded-2xl border bg-card p-5 shadow-card">
            <h2 className="text-xl font-semibold">Budget estimate</h2>
            <p className="text-xs text-muted-foreground">Estimates based on sample rates, not confirmed prices.</p>
            <dl className="mt-4 space-y-1.5 text-sm">
              {rows.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd>{inr(v)}</dd></div>)}
            </dl>
            <div className="mt-4 space-y-1.5 border-t pt-4 text-sm">
              <div className="flex justify-between font-semibold"><span>Estimated total</span><span>{inr(budget.total)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Your budget</span><span>{inr(Number(trip.budget))}</span></div>
              <div className={`flex justify-between font-semibold ${budget.overBudget ? "text-destructive" : "text-success"}`}>
                <span>{budget.overBudget ? "Over budget" : "Remaining"}</span><span>{inr(Math.abs(budget.remaining))}</span>
              </div>
              <div className="flex justify-between"><span className="text-muted-foreground">Per person</span><span>{inr(budget.perPerson)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Per day</span><span>{inr(budget.perDay)}</span></div>
            </div>
            {tips.length > 0 && (
              <ul className="mt-4 list-disc space-y-1 rounded-xl bg-muted p-3 pl-7 text-sm">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
            )}
          </section>
          <section className="rounded-2xl border bg-card p-5">
            <h2 className="text-xl font-semibold">Travel notes</h2>
            <Textarea className="mt-3" rows={5} maxLength={5000} value={notes} placeholder="Hotel name, booking refs, packing list…"
              onChange={(e) => { setNotes(e.target.value); setDirty(true); }} />
          </section>
        </aside>
      </div>
    </main>
  );
}
