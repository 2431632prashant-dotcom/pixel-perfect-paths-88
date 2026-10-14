import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { Clock, Heart, Ticket } from "lucide-react";
import { useFavourites } from "@/lib/favourites";
import { Badge } from "@/components/ui/badge";
import { ATTRACTIONS, CATEGORIES, DESTINATIONS } from "@/lib/destinations";
import { inr } from "@/lib/planner";

const search = z.object({ city: z.string().optional(), cat: z.string().optional(), fav: z.boolean().optional() });

export const Route = createFileRoute("/explore")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Explore attractions — Yatra" },
      { name: "description", content: "Browse tourist attractions across 10 Indian destinations, filtered by category." },
      { property: "og:title", content: "Explore attractions — Yatra" },
      { property: "og:description", content: "Forts, temples, beaches and adventures across India." },
    ],
  }),
  component: Explore,
});

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition ${active ? "bg-secondary text-secondary-foreground" : "bg-card hover:bg-muted"}`;

function Explore() {
  const { city, cat, fav } = Route.useSearch();
  const navigate = useNavigate({ from: "/explore" });
  const { isFav, toggle } = useFavourites();
  const list = ATTRACTIONS.filter((a) => (!city || a.destination === city) && (!cat || a.category === cat) && (!fav || isFav(a.id)));

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-semibold">Explore attractions</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sample data. Fees and durations are estimates — confirm locally.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button className={chip(!city)} onClick={() => navigate({ search: { cat, fav } })}>All cities</button>
        {DESTINATIONS.map((d) => (
          <button key={d.name} className={chip(city === d.name)} onClick={() => navigate({ search: { city: d.name, cat, fav } })}>{d.name}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={chip(!!fav)} onClick={() => navigate({ search: { city, cat, fav: fav ? undefined : true } })}>♥ Favourites</button>
        <button className={chip(!cat)} onClick={() => navigate({ search: { city, fav } })}>All types</button>
        {CATEGORIES.map((c) => (
          <button key={c.value} className={chip(cat === c.value)} onClick={() => navigate({ search: { city, cat: c.value, fav } })}>{c.label}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="mt-12 text-center text-muted-foreground">No attractions match these filters.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <article key={a.id} className="rounded-2xl border bg-card p-5">
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="capitalize">{a.category}</Badge>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">{a.destination}
                  <button onClick={() => toggle(a.id)} aria-label={isFav(a.id) ? "Remove from favourites" : "Add to favourites"}>
                    <Heart className={`h-4 w-4 ${isFav(a.id) ? "fill-primary text-primary" : ""}`} />
                  </button>
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold">{a.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
              <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />~{a.hours}h</span>
                <span className="flex items-center gap-1"><Ticket className="h-3.5 w-3.5" />{a.fee ? `~${inr(a.fee)} (est.)` : "Free (est.)"}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
