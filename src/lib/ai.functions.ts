import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { attractionsFor } from "./destinations";

export interface AiSuggestion {
  days: { day: number; attractionIds: string[] }[];
  tips: string[];
  error?: string;
}

export const suggestItinerary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ tripId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<AiSuggestion> => {
    const { data: trip, error } = await context.supabase.from("trips").select("*").eq("id", data.tripId).single();
    if (error || !trip) return { days: [], tips: [], error: "Trip not found." };
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { days: [], tips: [], error: "AI suggestions are not configured." };

    const pool = attractionsFor(trip.destination);
    const days = Math.round((Date.parse(trip.return_date) - Date.parse(trip.departure_date)) / 86400000) + 1;
    const list = pool.map((a) => `${a.id} | ${a.name} | ${a.category} | ~${a.hours}h | fee ~₹${a.fee}`).join("\n");
    const prompt = `Plan a ${days}-day trip to ${trip.destination} for ${trip.travellers} traveller(s), trip type "${trip.trip_type}", interests: ${trip.interests.join(", ") || "any"}, total budget ₹${trip.budget}.
Use ONLY these attraction ids (id | name | category | duration | fee):
${list}
Rules: at most 3 attractions per day, each id at most once, keep days light if budget is tight.
Reply with ONLY JSON: {"days":[{"day":1,"attractionIds":["..."]}],"tips":["short personalised tip", "..."]} with up to 4 tips. Do not state live prices, opening hours or weather.`;

    let streamError: unknown;
    try {
      const { createOpenAI } = await import("@ai-sdk/openai");
      const { streamText } = await import("ai");
      const provider = createOpenAI({
        baseURL: "https://ai.gateway.lovable.dev/v1",
        apiKey,
        headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      });
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        messages: [
          { role: "system", content: "You are a careful Indian travel planner. Output strict JSON only." },
          { role: "user", content: prompt },
        ],
        maxRetries: 0,
        onError: ({ error }) => { streamError = error; },
        providerOptions: {
          openai: {
            forceReasoning: true,
            reasoningEffort: "low",
            reasoningSummary: "auto",
            store: false,
            include: ["reasoning.encrypted_content"],
          },
        },
      });
      let text: string;
      try { text = await result.text; } catch (e) { throw streamError ?? e; }
      const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Partial<AiSuggestion>;
      // Validate: only known ids, no repeats, max 3 per day, only real day numbers.
      const valid = new Set(pool.map((a) => a.id));
      const used = new Set<string>();
      const out = (json.days ?? [])
        .filter((d) => Number.isInteger(d?.day) && d.day >= 1 && d.day <= days)
        .map((d) => ({
          day: d.day,
          attractionIds: (Array.isArray(d.attractionIds) ? d.attractionIds : [])
            .filter((id) => typeof id === "string" && valid.has(id) && !used.has(id) && used.add(id))
            .slice(0, 3),
        }));
      const tips = (json.tips ?? []).filter((t) => typeof t === "string").map((t) => t.slice(0, 200)).slice(0, 4);
      return { days: out, tips };
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      console.error("AI suggestion failed", status, e);
      if (status === 429) return { days: [], tips: [], error: "Too many requests — try again in a minute." };
      if (status === 402 || status === 403) return { days: [], tips: [], error: "AI credits are unavailable for this workspace." };
      return { days: [], tips: [], error: "AI suggestions are unavailable right now. Your plan is unchanged." };
    }
  });
