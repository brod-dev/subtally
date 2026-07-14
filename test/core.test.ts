import { test } from "node:test";
import assert from "node:assert/strict";
import {
  monthlyCost,
  yearlyCost,
  totalMonthly,
  categoryTotals,
  nextRenewal,
  daysUntilRenewal,
  upcoming,
  parseISO,
  toISO,
  isCycle,
  Subscription,
} from "../src/core.ts";

function sub(p: Partial<Subscription>): Subscription {
  return {
    id: "x",
    name: "X",
    cost: 10,
    cycle: "monthly",
    category: "Other",
    startDate: "2026-01-01",
    ...p,
  };
}

test("monthlyCost normalises each cycle", () => {
  assert.equal(monthlyCost(sub({ cost: 12, cycle: "monthly" })), 12);
  assert.equal(monthlyCost(sub({ cost: 120, cycle: "yearly" })), 10);
  assert.equal(monthlyCost(sub({ cost: 30, cycle: "quarterly" })), 10);
  // weekly: 52 weeks/yr => 4.333.. weeks per month
  assert.ok(Math.abs(monthlyCost(sub({ cost: 10, cycle: "weekly" })) - 43.333) < 0.01);
});

test("yearlyCost is 12x monthly", () => {
  const s = sub({ cost: 30, cycle: "quarterly" });
  assert.ok(Math.abs(yearlyCost(s) - 120) < 1e-9);
});

test("totalMonthly sums mixed cycles", () => {
  const subs = [
    sub({ cost: 12, cycle: "monthly" }),
    sub({ cost: 120, cycle: "yearly" }),
    sub({ cost: 30, cycle: "quarterly" }),
  ];
  assert.equal(totalMonthly(subs), 32);
});

test("categoryTotals groups, sorts, and computes share", () => {
  const subs = [
    sub({ category: "Streaming", cost: 30 }),
    sub({ category: "Streaming", cost: 10 }),
    sub({ category: "Tools", cost: 10 }),
  ];
  const cats = categoryTotals(subs);
  assert.equal(cats.length, 2);
  assert.equal(cats[0].category, "Streaming");
  assert.equal(cats[0].monthly, 40);
  assert.ok(Math.abs(cats[0].share - 0.8) < 1e-9);
  assert.ok(Math.abs(cats[1].share - 0.2) < 1e-9);
});

test("categoryTotals handles empty list without dividing by zero", () => {
  assert.deepEqual(categoryTotals([]), []);
});

test("nextRenewal walks forward to on/after 'from'", () => {
  const s = sub({ startDate: "2026-01-15", cycle: "monthly" });
  assert.equal(nextRenewal(s, parseISO("2026-03-20")), "2026-04-15");
  // exactly on an anchor date returns that date
  assert.equal(nextRenewal(s, parseISO("2026-02-15")), "2026-02-15");
});

test("nextRenewal handles yearly across a boundary", () => {
  const s = sub({ startDate: "2025-11-30", cycle: "yearly" });
  assert.equal(nextRenewal(s, parseISO("2026-07-14")), "2026-11-30");
});

test("daysUntilRenewal is never negative and counts whole days", () => {
  const s = sub({ startDate: "2026-07-20", cycle: "monthly" });
  assert.equal(daysUntilRenewal(s, parseISO("2026-07-14")), 6);
  assert.equal(daysUntilRenewal(s, parseISO("2026-07-20")), 0);
});

test("upcoming filters and sorts by soonest", () => {
  const subs = [
    sub({ id: "a", startDate: "2026-07-28", cycle: "monthly" }),
    sub({ id: "b", startDate: "2026-07-16", cycle: "monthly" }),
    sub({ id: "c", startDate: "2027-01-01", cycle: "yearly" }),
  ];
  const from = parseISO("2026-07-14");
  const soon = upcoming(subs, from, 14);
  assert.deepEqual(soon.map((x) => x.sub.id), ["b", "a"]);
});

test("parseISO rejects malformed and impossible dates", () => {
  assert.throws(() => parseISO("2026-13-01"));
  assert.throws(() => parseISO("not-a-date"));
  assert.throws(() => parseISO("2026-02-30"));
  assert.equal(toISO(parseISO("2026-07-14")), "2026-07-14");
});

test("isCycle guards input", () => {
  assert.ok(isCycle("weekly"));
  assert.ok(!isCycle("fortnightly"));
});
