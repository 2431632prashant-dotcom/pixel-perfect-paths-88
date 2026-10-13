import { describe, it, expect } from "vitest";
import { tripDays, generateItinerary, estimateBudget } from "./planner";

describe("planner", () => {
  it("rejects return before departure", () => {
    expect(tripDays("2026-05-10", "2026-05-08")).toBe(0);
  });
  it("Jaipur for 3 days gives a 3-day plan", () => {
    const p = generateItinerary({ destination: "Jaipur", departure: "2026-05-01", ret: "2026-05-03", travellers: 2, interests: [] });
    expect(p).toHaveLength(3);
    expect(p[2]?.date).toBe("2026-05-03");
  });
  it("total = sum of parts + 10% misc", () => {
    const b = estimateBudget({ budget: 10000, travellers: 2, days: 3, accommodation: "budget", transport: "train", itinerary: [] });
    // transport 1800*2*2=7200, stay 1500*1*2=3000, food 700*2*3=4200, local 1800, shop 2000 => 18200, misc 1820
    expect(b.total).toBe(20020);
    expect(b.overBudget).toBe(true);
    expect(b.perPerson).toBe(10010);
  });
});
