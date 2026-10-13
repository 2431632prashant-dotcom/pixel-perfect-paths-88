import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, DESTINATIONS, type Category } from "@/lib/destinations";
import { generateItinerary, tripDays } from "@/lib/planner";

export const Route = createFileRoute("/_authenticated/trips/new")({
  head: () => ({ meta: [{ title: "Plan a new trip — Yatra" }, { name: "description", content: "Create a trip and generate a day-wise itinerary." }] }),
  component: NewTrip,
});

const schema = z
  .object({
    starting_location: z.string().trim().min(2, "Enter a starting location").max(80),
    destination: z.enum(DESTINATIONS.map((d) => d.name) as [string, ...string[]]),
    departure_date: z.string().min(1, "Pick a departure date"),
    return_date: z.string().min(1, "Pick a return date"),
    travellers: z.coerce.number().int().min(1, "At least 1 traveller").max(50),
    budget: z.coerce.number().min(1000, "Budget must be at least ₹1,000").max(10000000),
    trip_type: z.string(),
    accommodation: z.enum(["budget", "standard", "luxury"]),
    transport: z.enum(["bus", "train", "flight", "car"]),
  })
  .refine((v) => v.return_date >= v.departure_date, { message: "Return date can't be before departure", path: ["return_date"] })
  .refine((v) => tripDays(v.departure_date, v.return_date) <= 30, { message: "Trips can be at most 30 days", path: ["return_date"] });

const select = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

function NewTrip() {
  const navigate = useNavigate();
  const [interests, setInterests] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Invalid input"); return; }
    const v = parsed.data;
    const itinerary = generateItinerary({ destination: v.destination, departure: v.departure_date, ret: v.return_date, travellers: v.travellers, interests });
    setBusy(true);
    const { data, error } = await supabase.from("trips").insert({ ...v, interests, itinerary: itinerary as never }).select("id").single();
    setBusy(false);
    if (error) { toast.error("Couldn't save trip. Please try again."); return; }
    toast.success("Itinerary generated!");
    navigate({ to: "/trips/$id", params: { id: data.id } });
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Plan a new trip</h1>
      <p className="mt-2 text-muted-foreground">Tell us the basics — we'll build a day-wise plan and budget.</p>
      <form onSubmit={submit} className="mt-8 grid gap-5 rounded-2xl border bg-card p-6 shadow-card sm:grid-cols-2">
        <Field label="Starting from"><Input name="starting_location" placeholder="e.g. Pune" required /></Field>
        <Field label="Destination">
          <select name="destination" className={select}>{DESTINATIONS.map((d) => <option key={d.name}>{d.name}</option>)}</select>
        </Field>
        <Field label="Departure date"><Input name="departure_date" type="date" required /></Field>
        <Field label="Return date"><Input name="return_date" type="date" required /></Field>
        <Field label="Travellers"><Input name="travellers" type="number" min={1} max={50} defaultValue={2} required /></Field>
        <Field label="Total budget (₹)"><Input name="budget" type="number" min={1000} step={500} defaultValue={25000} required /></Field>
        <Field label="Trip type">
          <select name="trip_type" className={select}>
            {["family", "adventure", "religious", "nature", "historical", "leisure"].map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </Field>
        <Field label="Accommodation">
          <select name="accommodation" className={select} defaultValue="standard">
            <option value="budget">Budget</option><option value="standard">Standard</option><option value="luxury">Luxury</option>
          </select>
        </Field>
        <Field label="Transport">
          <select name="transport" className={select} defaultValue="train">
            <option value="bus">Bus</option><option value="train">Train</option><option value="flight">Flight</option><option value="car">Car</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Label>Interests</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const on = interests.includes(c.value);
              return (
                <button type="button" key={c.value}
                  onClick={() => setInterests(on ? interests.filter((x) => x !== c.value) : [...interests, c.value])}
                  className={`rounded-full border px-3 py-1 text-sm ${on ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
        <Button type="submit" variant="hero" size="lg" className="sm:col-span-2" disabled={busy}>
          {busy ? "Generating…" : "Generate itinerary"}
        </Button>
      </form>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label>{label}</Label>{children}</div>;
}
