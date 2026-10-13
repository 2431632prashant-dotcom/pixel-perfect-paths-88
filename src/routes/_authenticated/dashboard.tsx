import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, MapPin, CalendarDays, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listTrips } from "@/lib/trips";
import { inr } from "@/lib/planner";
import { useUser } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "My trips — Yatra" }, { name: "description", content: "Your planned and saved trips." }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useUser();
  const { data: trips, isLoading, error } = useQuery({ queryKey: ["trips"], queryFn: listTrips });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = trips?.filter((t) => t.return_date >= today) ?? [];
  const name = (user?.user_metadata?.["name"] as string) || user?.email?.split("@")[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Namaste{name ? `, ${name}` : ""}</p>
          <h1 className="text-4xl font-semibold">Your trips</h1>
        </div>
        <Button asChild variant="hero" size="lg"><Link to="/trips/new"><Plus className="h-4 w-4" />Create new trip</Link></Button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Trips planned" value={trips?.length ?? "–"} />
        <Stat label="Upcoming" value={trips ? upcoming.length : "–"} />
        <Stat label="Destinations" value={trips ? new Set(trips.map((t) => t.destination)).size : "–"} />
      </div>

      <section className="mt-10">
        {isLoading && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>}
        {error && <p className="text-destructive">Couldn't load trips. Check your connection and try again.</p>}
        {trips && trips.length === 0 && (
          <div className="rounded-2xl border border-dashed p-12 text-center">
            <h3 className="text-xl font-semibold">No trips yet</h3>
            <p className="mt-1 text-muted-foreground">Plan your first adventure in under a minute.</p>
          </div>
        )}
        {trips && trips.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((t) => (
              <Link key={t.id} to="/trips/$id" params={{ id: t.id }} className="group rounded-2xl border bg-card p-5 transition hover:shadow-card">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />From {t.starting_location}</div>
                <h3 className="mt-2 text-2xl font-semibold group-hover:text-primary">{t.destination}</h3>
                <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{t.departure_date} → {t.return_date}</p>
                  <p className="flex items-center gap-2"><Users className="h-4 w-4" />{t.travellers} traveller(s) · {inr(Number(t.budget))}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold">{value}</p>
    </div>
  );
}
