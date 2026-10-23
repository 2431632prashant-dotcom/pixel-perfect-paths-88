import { describe, expect, it } from "vitest";
import { expenseSchema, expenseSummary, readPacking } from "./trip-tools";

describe("trip expenses", () => {
  const base = { id: "meal", name: "Lunch", category: "Food" as const, date: "2026-10-23" };
  it("compares actual expenses with the trip budget without rounding errors", () => {
    expect(expenseSummary([{ ...base, amount: 125.5 }, { ...base, id: "taxi", amount: 250 }], 1000)).toEqual({ spent: 375.5, remaining: 624.5, overBudget: false });
  });
  it("marks spending above the budget", () => {
    expect(expenseSummary([{ ...base, amount: 1100 }], 1000)).toEqual({ spent: 1100, remaining: -100, overBudget: true });
  });
  it("rejects zero and negative expenses", () => {
    expect(expenseSchema.safeParse({ ...base, amount: 0 }).success).toBe(false);
    expect(expenseSchema.safeParse({ ...base, amount: -10 }).success).toBe(false);
  });
});
describe("packing", () => {
  it("preserves each item's packed state", () => {
    expect(readPacking([{ id: "id", name: "Photo ID", packed: true }])).toEqual([{ id: "id", name: "Photo ID", packed: true }]);
  });
});