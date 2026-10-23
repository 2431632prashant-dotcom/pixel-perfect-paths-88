import { useState } from "react";
import { Check, Plus, Trash2, Backpack, Receipt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { getOffline, saveOffline } from "@/lib/offline";
import { defaultPacking, expenseSchema, expenseSummary, EXPENSE_CATEGORIES, readExpenses, readPacking, type Expense, type PackingItem } from "@/lib/trip-tools";
import type { Trip } from "@/lib/trips";
import { inr } from "@/lib/planner";

export function TripTools({ trip, offline = false }: { trip: Trip; offline?: boolean }) {
  const [packing, setPacking] = useState(() => readPacking(trip.packing_items));
  const [expenses, setExpenses] = useState(() => readExpenses(trip.expenses));
  const [busy, setBusy] = useState(false);
  const summary = expenseSummary(expenses, Number(trip.budget));

  async function persist(nextPacking: PackingItem[], nextExpenses: Expense[]) {
    setBusy(true);
    try {
      const fields = { packing_items: nextPacking, expenses: nextExpenses };
      const saved = await getOffline(trip.id);
      if (offline) {
        await saveOffline({ ...(saved ?? trip), ...fields }, saved?.pendingSync ?? false);
      } else {
        const { error } = await supabase.from("trips").update(fields).eq("id", trip.id);
        if (error) throw error;
        if (saved) await saveOffline({ ...saved, ...fields }, saved.pendingSync);
      }
      setPacking(nextPacking); setExpenses(nextExpenses);
      return true;
    } catch { toast.error("Couldn't save. Your previous items are unchanged."); return false; }
    finally { setBusy(false); }
  }

  async function addPacking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget;
    const name = String(new FormData(form).get("item") ?? "").trim();
    if (!name) return;
    if (await persist([...packing, { id: crypto.randomUUID(), name: name.slice(0, 100), packed: false }], expenses)) form.reset();
  }
  async function addExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    const parsed = expenseSchema.safeParse({ id: crypto.randomUUID(), name: f.get("name"), amount: Number(f.get("amount")), category: f.get("category"), date: f.get("date") });
    if (!parsed.success) { toast.error("Enter a description, date and positive amount."); return; }
    if (await persist(packing, [...expenses, { ...parsed.data, amount: Math.round(parsed.data.amount * 100) / 100 }])) form.reset();
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="packing-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="packing-title" className="flex items-center gap-2 text-2xl font-semibold"><Backpack className="h-5 w-5 text-primary" />Packing checklist</h2>
          <span className="text-sm text-muted-foreground">{packing.filter(p => p.packed).length}/{packing.length} packed</span>
        </div>
        {packing.length === 0 && <Button variant="outline" size="sm" className="mt-3" disabled={busy} onClick={() => persist(defaultPacking(), expenses)}><Plus className="h-4 w-4" />Add essentials</Button>}
        <ul className="mt-4 divide-y">
          {packing.map(item => <li key={item.id} className="flex items-center gap-3 py-3">
            <Checkbox id={`pack-${item.id}`} checked={item.packed} disabled={busy} onCheckedChange={checked => persist(packing.map(p => p.id === item.id ? { ...p, packed: checked === true } : p), expenses)} />
            <Label htmlFor={`pack-${item.id}`} className={`min-w-0 flex-1 break-words ${item.packed ? "text-muted-foreground line-through" : ""}`}>{item.name}</Label>
            <Button variant="ghost" size="icon" disabled={busy} aria-label={`Remove ${item.name}`} title={`Remove ${item.name}`} onClick={() => persist(packing.filter(p => p.id !== item.id), expenses)}><Trash2 className="h-4 w-4" /></Button>
          </li>)}
        </ul>
        <form onSubmit={addPacking} className="mt-3 flex gap-2">
          <Input name="item" aria-label="Packing item" placeholder="Add an item" maxLength={100} required disabled={busy} />
          <Button type="submit" variant="outline" size="icon" disabled={busy} aria-label="Add packing item" title="Add packing item"><Plus className="h-4 w-4" /></Button>
        </form>
      </section>
      <section aria-labelledby="expenses-title">
        <h2 id="expenses-title" className="flex items-center gap-2 text-2xl font-semibold"><Receipt className="h-5 w-5 text-primary" />Trip expenses</h2>
        <dl className="my-4 grid grid-cols-2 gap-4 border-y py-4 text-sm">
          <div><dt className="text-muted-foreground">Actual spending</dt><dd className="mt-1 text-xl font-semibold">{inr(summary.spent)}</dd></div>
          <div><dt className="text-muted-foreground">{summary.overBudget ? "Over budget" : "Budget remaining"}</dt><dd className={`mt-1 text-xl font-semibold ${summary.overBudget ? "text-destructive" : "text-success"}`}>{inr(Math.abs(summary.remaining))}</dd></div>
        </dl>
        <form onSubmit={addExpense} className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor={`expense-name-${trip.id}`}>Description</Label><Input id={`expense-name-${trip.id}`} name="name" className="mt-1" placeholder="e.g. Lunch" maxLength={100} required disabled={busy} /></div>
          <div><Label htmlFor={`expense-amount-${trip.id}`}>Amount (₹)</Label><Input id={`expense-amount-${trip.id}`} name="amount" className="mt-1" type="number" min="0.01" max="10000000" step="0.01" placeholder="0.00" required disabled={busy} /></div>
          <div><Label htmlFor={`expense-category-${trip.id}`}>Category</Label><select id={`expense-category-${trip.id}`} name="category" className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm" disabled={busy}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div><Label htmlFor={`expense-date-${trip.id}`}>Date</Label><Input id={`expense-date-${trip.id}`} name="date" className="mt-1" type="date" defaultValue={trip.departure_date} required disabled={busy} /></div>
          <Button type="submit" variant="outline" className="sm:col-span-2" disabled={busy}><Plus className="h-4 w-4" />{busy ? "Saving…" : "Add expense"}</Button>
        </form>
        {expenses.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No expenses recorded.</p> : <ul className="mt-4 divide-y">{expenses.map(expense => <li key={expense.id} className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{expense.name}</p><p className="text-xs text-muted-foreground">{expense.category} · {expense.date}</p></div>
          <span className="shrink-0 text-sm font-semibold">{inr(expense.amount)}</span>
          <Button variant="ghost" size="icon" aria-label={`Delete expense ${expense.name}`} title="Delete expense" disabled={busy} onClick={() => persist(packing, expenses.filter(e => e.id !== expense.id))}><Trash2 className="h-4 w-4" /></Button>
        </li>)}</ul>}
      </section>
      {busy && <p role="status" className="flex items-center gap-1 text-xs text-muted-foreground"><Check className="h-3 w-3" />Saving…</p>}
    </div>
  );
}