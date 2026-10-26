import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Lightbulb, Utensils, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { downloadItinerary } from "@/lib/itinerary-download";
import { listOffline, saveOffline, type OfflineTrip } from "@/lib/offline";
import { CATEGORIES, DESTINATIONS, attractionById, type Category } from "@/lib/destinations";
import { estimateBudget, generateItinerary, inr, tripDays, type Accommodation, type Transport } from "@/lib/planner";

export const Route = createFileRoute("/offline")({
  head: () => ({
    meta: [
      { title: "Offline trips — Yatra" },
      { name: "description", content: "Open trips saved on this device and plan new ones without internet." },
      { property: "og:title", content: "Offline trips — Yatra" },
      { property: "og:description", content: "Your saved Yatra trips, available with no connection." },
    ],
  }),
  component: OfflinePage,
});

const select = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function OfflinePage() {
  const [trips, setTrips] = useState<OfflineTrip[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [interests, setInterests] = useState<Category[]>([]);
  const load = () => listOffline().then(setTrips).catch(() => {});
  useEffect(() => {
    load();
    const on = () => setOnline(navigator.onLine);
    on();
    window.addEventListener("online", on); window.addEventListener("offline", on);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);

  async function plan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const dep = f["departure_date"] ?? "", ret = f["return_date"] ?? "";
    const travellers = Number(f["travellers"]), budget = Number(f["budget"]);
    if ((f["starting_location"] ?? "").trim().length < 2) return void toast.error("Enter a starting location");
    if (!dep || !ret || ret < dep) return void toast.error("Return date can't be before departure");
    if (tripDays(dep, ret) > 30) return void toast.error("Trips can be at most 30 days");
    if (!(travellers >= 1 && travellers <= 50)) return void toast.error("Travellers must be 1–50");
    if (!(budget >= 1000)) return void toast.error("Budget must be at least ₹1,000");
    const destination = f["destination"] ?? "Jaipur";
    const now = new Date().toISOString();
    const trip = {
      id: crypto.randomUUID(), user_id: "", created_at: now, updated_at: now, notes: "",
      starting_location: (f["starting_location"] ?? "").trim(), destination, departure_date: dep, return_date: ret,
      packing_items: [], expenses: [],
      travellers, budget, trip_type: f["trip_type"] ?? "leisure", accommodation: f["accommodation"] ?? "standard",
      transport: f["transport"] ?? "train", interests,
      itinerary: generateItinerary({ destination, departure: dep, ret, travellers, interests }),
    };
    try {
      await saveOffline(trip, true);
      toast.success("Trip planned on this device — it will upload to your account when you're back online");
      await load(); setOpenId(trip.id);
    } catch { toast.error("Couldn't save on this device."); }
  }

  const open = trips.find((t) => t.id === openId);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="flex items-center gap-3 text-4xl font-semibold"><WifiOff className="h-7 w-7" />Offline trips</h1>
      <p className="mt-2 text-muted-foreground">
        {online ? <>You're online. <Link to="/dashboard" className="text-primary underline">Go to My trips</Link> for the full planner.</> : "You're offline. Trips saved on this device are shown below."}
      </p>

      <section className="mt-8">
        <h2 className="text-2xl font-semibold">Saved on this device</h2>
        {trips.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing saved yet. Open a trip while online and tap "Save offline".</p> : (
          <ul className="mt-3 space-y-2">{trips.map((t) => (
            <li key={t.id}>
              <button onClick={() => setOpenId(openId === t.id ? null : t.id)} className="flex w-full items-center justify-between rounded-xl border bg-card p-3 text-left text-sm hover:border-primary">
                <span className="font-medium">{t.destination} · {t.departure_date}</span>
                {t.pendingSync && <span className="text-xs text-muted-foreground">Waiting to upload</span>}
              </button>
            </li>))}</ul>
        )}
      </section>

      {open && <TripDetail trip={open} />}

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Plan a trip offline</h2>
        <form onSubmit={plan} className="mt-4 grid gap-4 rounded-2xl border bg-card p-6 sm:grid-cols-2">
          <F label="Starting from"><Input name="starting_location" placeholder="e.g. Pune" required /></F>
          <F label="Destination"><select name="destination" className={select}>{DESTINATIONS.map((d) => <option key={d.name}>{d.name}</option>)}</select></F>
          <F label="Departure date"><Input name="departure_date" type="date" required /></F>
          <F label="Return date"><Input name="return_date" type="date" required /></F>
          <F label="Travellers"><Input name="travellers" type="number" min={1} max={50} defaultValue={2} required /></F>
          <F label="Total budget (₹)"><Input name="budget" type="number" min={1000} step={500} defaultValue={25000} required /></F>
          <F label="Trip type"><select name="trip_type" className={select}>{["family", "adventure", "religious", "nature", "historical", "leisure"].map((t) => <option key={t} value={t}>{t}</option>)}</select></F>
          <F label="Accommodation"><select name="accommodation" className={select} defaultValue="standard"><option value="budget">Budget</option><option value="standard">Standard</option><option value="luxury">Luxury</option></select></F>
          <F label="Transport"><select name="transport" className={select} defaultValue="train"><option value="bus">Bus</option><option value="train">Train</option><option value="flight">Flight</option><option value="car">Car</option></select></F>
          <div className="sm:col-span-2">
            <Label>Interests</Label>
            <div className="mt-2 flex flex-wrap gap-2">{CATEGORIES.map((c) => { const on = interests.includes(c.value); return (
              <button type="button" key={c.value} onClick={() => setInterests(on ? interests.filter((x) => x !== c.value) : [...interests, c.value])}
                className={`rounded-full border px-3 py-1 text-sm ${on ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{c.label}</button>); })}</div>
          </div>
          <Button type="submit" variant="hero" size="lg" className="sm:col-span-2">Generate itinerary</Button>
        </form>
      </section>
    </main>
  );
}

function TripDetail({ trip }: { trip: OfflineTrip }) {
  const days = tripDays(trip.departure_date, trip.return_date);
  const b = estimateBudget({ budget: Number(trip.budget), travellers: trip.travellers, days, accommodation: trip.accommodation as Accommodation, transport: trip.transport as Transport, itinerary: trip.itinerary });
  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-2xl border bg-card p-5">
        <Button variant="outline" size="sm" className="mb-4" onClick={() => downloadItinerary(trip, trip.itinerary, trip.notes)}>Download PDF</Button>
        <p className="text-sm text-muted-foreground">{trip.starting_location} → {trip.destination} · {days} day(s) · {trip.travellers} traveller(s)</p>
        <p className="mt-2 text-sm">Estimated total <span className="font-semibold">{inr(b.total)}</span> · Your budget {inr(Number(trip.budget))} ·{" "}
          <span className={b.overBudget ? "text-destructive" : "text-success"}>{b.overBudget ? "Over" : "Remaining"} {inr(Math.abs(b.remaining))}</span></p>
        {trip.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{trip.notes}</p>}
      </div>
      {trip.itinerary.map((d) => (
        <div key={d.day} className="rounded-2xl border bg-card p-5">
          <p className="text-xs uppercase tracking-wider text-primary">Day {d.day} · {d.date}</p>
          <ol className="mt-3 space-y-2">{d.activities.map((a) => { const at = a.attractionId ? attractionById(a.attractionId) : null; return (
            <li key={a.title + a.start} className="flex gap-3 text-sm"><span className="w-12 font-mono text-muted-foreground">{a.start}</span>
              <span className="flex items-center gap-2">{!at && <Utensils className="h-4 w-4 text-primary" />}{a.title}</span></li>); })}</ol>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Lightbulb className="h-4 w-4 shrink-0 text-primary" />{d.tip}</p>
        </div>
      ))}
    </section>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
