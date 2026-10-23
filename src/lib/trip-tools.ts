import { z } from "zod";

export const packingItemSchema = z.object({ id: z.string(), name: z.string().trim().min(1).max(100), packed: z.boolean() });
export const expenseSchema = z.object({
  id: z.string(), name: z.string().trim().min(1).max(100),
  category: z.enum(["Transport", "Stay", "Food", "Attractions", "Shopping", "Other"]),
  amount: z.number().finite().positive().max(10000000), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type PackingItem = z.infer<typeof packingItemSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export const EXPENSE_CATEGORIES = expenseSchema.shape.category.options;
export function readPacking(value: unknown): PackingItem[] {
  const parsed = z.array(packingItemSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}
export function readExpenses(value: unknown): Expense[] {
  const parsed = z.array(expenseSchema).safeParse(value);
  return parsed.success ? parsed.data : [];
}
export function expenseSummary(expenses: Expense[], budget: number) {
  const spent = Math.round(expenses.reduce((sum, e) => sum + e.amount, 0) * 100) / 100;
  return { spent, remaining: Math.round((budget - spent) * 100) / 100, overBudget: spent > budget };
}
export function defaultPacking(): PackingItem[] {
  return ["Photo ID", "Tickets and bookings", "Phone charger", "Clothes", "Toiletries", "Medicines", "Water bottle"].map((name, i) => ({ id: `essential-${i}`, name, packed: false }));
}