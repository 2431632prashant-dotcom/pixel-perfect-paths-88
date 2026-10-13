import { attractionsFor, type Attraction, type Category } from "./destinations";

export type Accommodation = "budget" | "standard" | "luxury";
export type Transport = "bus" | "train" | "flight" | "car";

export interface Activity {
  attractionId: string | null; // null = food break / custom
  title: string;
  start: string; // HH:MM
  hours: number;
  cost: number; // estimated, whole group
}

export interface DayPlan {
  day: number;
  date: string; // YYYY-MM-DD
  activities: Activity[];
  tip: string;
}

// Estimated rates in INR (sample values, not live prices)
export const RATES = {
  transportPerPerson: { bus: 1000, train: 1800, flight: 6500, car: 2500 } as Record<Transport, number>,
  roomPerNight: { budget: 1500, standard: 3500, luxury: 9000 } as Record<Accommodation, number>,
  foodPerPersonPerDay: 700,
  localTravelPerDay: 600,
  shoppingPerPerson: 1000,
  miscRate: 0.1,
};

export function tripDays(departure: string, ret: string): number {
  const d = Date.parse(departure);
  const r = Date.parse(ret);
  if (Number.isNaN(d) || Number.isNaN(r) || r < d) return 0;
  return Math.round((r - d) / 86400000) + 1;
}

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const fmt = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

const TIPS = [
  "Start early to beat crowds and heat.",
  "Carry water and a light scarf for temple visits.",
  "Confirm opening hours locally — times shown are estimates.",
  "Try a local thali for lunch.",
  "Keep small change for entry tickets and tips.",
];

function rank(list: Attraction[], interests: Category[]) {
  return [...list].sort(
    (x, y) => Number(interests.includes(y.category)) - Number(interests.includes(x.category)),
  );
}

/** Lay out a single day's activities from 09:00, with a lunch break and 30 min travel gaps. */
export function scheduleDay(items: Attraction[], travellers: number): Activity[] {
  const out: Activity[] = [];
  let t = 9 * 60;
  let lunched = false;
  for (const at of items) {
    if (!lunched && t >= 12 * 60 + 30) {
      out.push({ attractionId: null, title: "Lunch break", start: fmt(t), hours: 1, cost: 0 });
      t += 60;
      lunched = true;
    }
    out.push({ attractionId: at.id, title: at.name, start: fmt(t), hours: at.hours, cost: at.fee * travellers });
    t += Math.round(at.hours * 60) + 30;
  }
  if (!lunched) out.push({ attractionId: null, title: "Lunch break", start: fmt(Math.max(t, 13 * 60)), hours: 1, cost: 0 });
  return out;
}

export function generateItinerary(input: {
  destination: string;
  departure: string;
  ret: string;
  travellers: number;
  interests: Category[];
}): DayPlan[] {
  const days = tripDays(input.departure, input.ret);
  const pool = rank(attractionsFor(input.destination), input.interests);
  const perDay = Math.max(1, Math.min(3, Math.ceil(pool.length / Math.max(days, 1))));
  const plans: DayPlan[] = [];
  for (let i = 0; i < days; i++) {
    const slice = pool.slice(i * perDay, i * perDay + perDay);
    plans.push({
      day: i + 1,
      date: addDays(input.departure, i),
      activities: slice.length ? scheduleDay(slice, input.travellers) : [
        { attractionId: null, title: "Free day — explore at your own pace", start: "10:00", hours: 4, cost: 0 },
      ],
      tip: TIPS[i % TIPS.length] ?? "",
    });
  }
  return plans;
}

export interface BudgetBreakdown {
  transport: number;
  accommodation: number;
  food: number;
  localTravel: number;
  attractions: number;
  shopping: number;
  misc: number;
  total: number;
  perPerson: number;
  perDay: number;
  remaining: number;
  overBudget: boolean;
}

export function estimateBudget(input: {
  budget: number;
  travellers: number;
  days: number;
  accommodation: Accommodation;
  transport: Transport;
  itinerary: DayPlan[];
}): BudgetBreakdown {
  const { travellers, days } = input;
  const nights = Math.max(days - 1, 0);
  const rooms = Math.ceil(travellers / 2);
  const transport = RATES.transportPerPerson[input.transport] * travellers * 2; // round trip
  const accommodation = RATES.roomPerNight[input.accommodation] * rooms * nights;
  const food = RATES.foodPerPersonPerDay * travellers * days;
  const localTravel = RATES.localTravelPerDay * days;
  const attractions = input.itinerary.flatMap((d) => d.activities).reduce((s, a) => s + a.cost, 0);
  const shopping = RATES.shoppingPerPerson * travellers;
  const subtotal = transport + accommodation + food + localTravel + attractions + shopping;
  const misc = Math.round(subtotal * RATES.miscRate);
  const total = subtotal + misc;
  return {
    transport, accommodation, food, localTravel, attractions, shopping, misc, total,
    perPerson: Math.round(total / travellers),
    perDay: days ? Math.round(total / days) : total,
    remaining: input.budget - total,
    overBudget: total > input.budget,
  };
}

export function budgetSuggestions(b: BudgetBreakdown, acc: Accommodation, tr: Transport): string[] {
  if (!b.overBudget) return [];
  const s: string[] = [];
  if (acc !== "budget") s.push("Switch to budget accommodation (homestays, hostels).");
  if (tr === "flight") s.push("Take a train instead of a flight.");
  if (b.attractions > 0) s.push("Remove a few paid attractions.");
  s.push("Shorten the trip by a day or travel off-season.");
  return s;
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
