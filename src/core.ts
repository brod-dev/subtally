// Core domain logic for subtally. Pure, dependency-free, unit-tested.

export type Cycle = "weekly" | "monthly" | "quarterly" | "yearly";

export interface Subscription {
  id: string;
  name: string;
  cost: number; // in the account's single currency, per billing cycle
  cycle: Cycle;
  category: string;
  startDate: string; // ISO yyyy-mm-dd, the first/anchor billing date
}

export const CYCLES: Cycle[] = ["weekly", "monthly", "quarterly", "yearly"];

// Average months per cycle. Weekly uses 52/12 weeks per month for a fair blend.
const MONTHS_PER_CYCLE: Record<Cycle, number> = {
  weekly: 12 / 52,
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

/** Normalise any billing cycle to an equivalent monthly cost. */
export function monthlyCost(sub: Pick<Subscription, "cost" | "cycle">): number {
  return sub.cost / MONTHS_PER_CYCLE[sub.cycle];
}

/** Equivalent yearly cost. */
export function yearlyCost(sub: Pick<Subscription, "cost" | "cycle">): number {
  return monthlyCost(sub) * 12;
}

/** Sum of monthly-equivalent cost across a list. */
export function totalMonthly(subs: Subscription[]): number {
  return subs.reduce((acc, s) => acc + monthlyCost(s), 0);
}

/** Group monthly-equivalent spend by category, sorted high to low. */
export function categoryTotals(
  subs: Subscription[]
): { category: string; monthly: number; share: number }[] {
  const map = new Map<string, number>();
  for (const s of subs) {
    map.set(s.category, (map.get(s.category) ?? 0) + monthlyCost(s));
  }
  const total = totalMonthly(subs);
  return [...map.entries()]
    .map(([category, monthly]) => ({
      category,
      monthly,
      share: total === 0 ? 0 : monthly / total,
    }))
    .sort((a, b) => b.monthly - a.monthly);
}

function addCycle(date: Date, cycle: Cycle): Date {
  const d = new Date(date.getTime());
  switch (cycle) {
    case "weekly":
      d.setUTCDate(d.getUTCDate() + 7);
      break;
    case "monthly":
      d.setUTCMonth(d.getUTCMonth() + 1);
      break;
    case "quarterly":
      d.setUTCMonth(d.getUTCMonth() + 3);
      break;
    case "yearly":
      d.setUTCFullYear(d.getUTCFullYear() + 1);
      break;
  }
  return d;
}

/**
 * The next renewal date on/after `from`, walking forward from the anchor
 * `startDate` by whole cycles. Returns an ISO yyyy-mm-dd string.
 */
export function nextRenewal(sub: Subscription, from: Date): string {
  let d = parseISO(sub.startDate);
  // Fast-forward without looping thousands of times for old anchors.
  let guard = 0;
  while (d.getTime() < atMidnight(from).getTime() && guard < 10000) {
    d = addCycle(d, sub.cycle);
    guard++;
  }
  return toISO(d);
}

/** Whole days between today and the next renewal (>= 0). */
export function daysUntilRenewal(sub: Subscription, from: Date): number {
  const next = parseISO(nextRenewal(sub, from));
  const ms = next.getTime() - atMidnight(from).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}

/** Subscriptions renewing within `days`, soonest first. */
export function upcoming(
  subs: Subscription[],
  from: Date,
  days: number
): { sub: Subscription; date: string; inDays: number }[] {
  return subs
    .map((sub) => ({
      sub,
      date: nextRenewal(sub, from),
      inDays: daysUntilRenewal(sub, from),
    }))
    .filter((x) => x.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays);
}

// --- date helpers (UTC, date-only) ---

export function parseISO(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) throw new Error(`Invalid date "${s}" (expected YYYY-MM-DD)`);
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  if (
    date.getUTCFullYear() !== +y ||
    date.getUTCMonth() !== +mo - 1 ||
    date.getUTCDate() !== +d
  ) {
    throw new Error(`Invalid date "${s}"`);
  }
  return date;
}

export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function atMidnight(d: Date): Date {
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
}

export function isCycle(x: string): x is Cycle {
  return (CYCLES as string[]).includes(x);
}

export function shortId(): string {
  return Math.random().toString(36).slice(2, 8);
}
