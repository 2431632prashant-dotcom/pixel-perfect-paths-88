import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Wallet, MapPinned, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DESTINATIONS } from "@/lib/destinations";
import hero from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Yatra — Smart Trip Planner for India" },
      { name: "description", content: "Plan day-wise itineraries, estimate budgets and save trips for offline use across India's top destinations." },
      { property: "og:title", content: "Yatra — Smart Trip Planner for India" },
      { property: "og:description", content: "Day-wise itineraries, budget estimates and saved trips for Jaipur, Goa, Manali and more." },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: CalendarDays, title: "Day-wise itinerary", text: "Attractions ordered by your interests, with lunch breaks and timings." },
  { icon: Wallet, title: "Budget calculator", text: "Transport, stay, food and fees estimated against your budget." },
  { icon: MapPinned, title: "10 Indian destinations", text: "From the Taj Mahal to the ghats of Varanasi." },
  { icon: WifiOff, title: "Offline (coming next)", text: "Save your plan on your phone for the road." },
];

function Index() {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <img src={hero} alt="Desert fort at sunset with camels" width={1600} height={912} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-32 text-primary-foreground sm:pt-44">
          <p className="text-sm uppercase tracking-[0.25em] text-accent">Smart trip planner</p>
          <h1 className="mt-4 max-w-2xl text-5xl font-semibold leading-tight sm:text-6xl">Your India trip, planned day by day.</h1>
          <p className="mt-5 max-w-lg text-lg opacity-90">Pick a destination, dates and budget. Get an itinerary and cost estimate in seconds.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="hero"><Link to="/trips/new">Plan a trip</Link></Button>
            <Button asChild size="lg" variant="secondary" className="rounded-full"><Link to="/explore">Explore attractions</Link></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-6">
            <f.icon className="h-6 w-6 text-primary" />
            <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <h2 className="text-3xl font-semibold">Popular destinations</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {DESTINATIONS.map((d) => (
            <Link key={d.name} to="/explore" search={{ city: d.name }} className="group rounded-2xl border bg-card p-5 transition hover:shadow-card">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{d.state}</p>
              <h3 className="mt-1 text-xl font-semibold group-hover:text-primary">{d.name}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d.tagline}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
