import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { DayPlan } from "./planner";

export type Trip = Omit<Tables<"trips">, "itinerary"> & { itinerary: DayPlan[] };

export async function listTrips(): Promise<Trip[]> {
  const { data, error } = await supabase.from("trips").select("*").order("departure_date");
  if (error) throw error;
  return data as unknown as Trip[];
}

export async function getTrip(id: string): Promise<Trip> {
  const { data, error } = await supabase.from("trips").select("*").eq("id", id).single();
  if (error) throw error;
  return data as unknown as Trip;
}
