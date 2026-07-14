#!/usr/bin/env node
import {
  Subscription,
  monthlyCost,
  yearlyCost,
  totalMonthly,
  categoryTotals,
  nextRenewal,
  daysUntilRenewal,
  upcoming,
  isCycle,
  shortId,
  parseISO,
  toISO,
  CYCLES,
} from "./core.js";
import { load, save, Store } from "./store.js";
import { c, money, pct, table, bar } from "./format.js";

const LOGO = c.cyan("  ◔ subtally");

function parseArgs(argv: string[]): {
  cmd: string;
  positionals: string[];
  flags: Record<string, string>;
} {
  const [cmd = "help", ...rest] = argv;
  const positionals: string[] = [];
  const flags: Record<string, string> = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = rest[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = "true";
      }
    } else {
      positionals.push(a);
    }
  }
  return { cmd, positionals, flags };
}

function fail(msg: string): never {
  console.error(c.red("✗ ") + msg);
  process.exit(1);
}

function today(): Date {
  return parseISO(toISO(new Date()));
}

function cmdAdd(store: Store, flags: Record<string, string>) {
  const name = flags.name;
  const cost = Number(flags.cost);
  const cycle = flags.cycle ?? "monthly";
  const category = flags.category ?? "Other";
  const start = flags.start ?? toISO(new Date());

  if (!name) fail("--name is required (e.g. --name Netflix)");
  if (!Number.isFinite(cost) || cost < 0) fail("--cost must be a positive number");
  if (!isCycle(cycle)) fail(`--cycle must be one of: ${CYCLES.join(", ")}`);
  parseISO(start); // validate

  const sub: Subscription = {
    id: shortId(),
    name,
    cost,
    cycle,
    category,
    startDate: start,
  };
  store.subs.push(sub);
  save(store);
  console.log(
    c.green("✓ ") +
      `Added ${c.bold(name)} — ${money(cost, store.currency)}/${cycle} ` +
      c.dim(`(${money(monthlyCost(sub), store.currency)}/mo · id ${sub.id})`)
  );
}

function cmdRemove(store: Store, positionals: string[]) {
  const id = positionals[0];
  if (!id) fail("usage: subtally remove <id>");
  const before = store.subs.length;
  const removed = store.subs.find((s) => s.id === id);
  store.subs = store.subs.filter((s) => s.id !== id);
  if (store.subs.length === before) fail(`No subscription with id "${id}"`);
  save(store);
  console.log(c.green("✓ ") + `Removed ${c.bold(removed!.name)} (${id})`);
}

function cmdList(store: Store) {
  if (store.subs.length === 0) return emptyState();
  const now = today();
  const rows = [...store.subs]
    .sort((a, b) => daysUntilRenewal(a, now) - daysUntilRenewal(b, now))
    .map((s) => {
      const inDays = daysUntilRenewal(s, now);
      const soon = inDays <= 7 ? c.yellow(`${inDays}d`) : c.dim(`${inDays}d`);
      return [
        c.dim(s.id),
        c.bold(s.name),
        s.category,
        `${money(s.cost, store.currency)}/${s.cycle[0]}`,
        money(monthlyCost(s), store.currency),
        `${nextRenewal(s, now)} ${soon}`,
      ];
    });
  console.log(
    table(
      [
        { header: "ID" },
        { header: "Name" },
        { header: "Category" },
        { header: "Billed", align: "right" },
        { header: "Monthly", align: "right" },
        { header: "Next renewal" },
      ],
      rows
    )
  );
}

function cmdSummary(store: Store) {
  if (store.subs.length === 0) return emptyState();
  const now = today();
  const mo = totalMonthly(store.subs);
  const yr = mo * 12;
  console.log("");
  console.log(
    `  ${c.bold(money(mo, store.currency))}${c.dim("/mo")}   ` +
      `${c.bold(money(yr, store.currency))}${c.dim("/yr")}   ` +
      c.dim(`across ${store.subs.length} subscription${store.subs.length === 1 ? "" : "s"}`)
  );
  console.log("");
  console.log(c.bold("  By category"));
  const cats = categoryTotals(store.subs);
  const rows = cats.map((cat) => [
    cat.category,
    money(cat.monthly, store.currency),
    bar(cat.share),
    pct(cat.share),
  ]);
  console.log(
    table(
      [
        { header: "Category" },
        { header: "Monthly", align: "right" },
        { header: "Share" },
        { header: "%", align: "right" },
      ],
      rows
    )
  );

  const soon = upcoming(store.subs, now, 14);
  if (soon.length) {
    console.log("");
    console.log(c.bold("  Renewing in the next 14 days"));
    for (const u of soon) {
      const when = u.inDays === 0 ? "today" : `in ${u.inDays}d`;
      console.log(
        `   ${c.yellow("•")} ${c.bold(u.sub.name)} ` +
          c.dim(`${money(u.sub.cost, store.currency)} · ${u.date} (${when})`)
      );
    }
  }
  console.log("");
}

function emptyState() {
  console.log("");
  console.log(c.dim("  No subscriptions yet."));
  console.log(
    c.dim("  Add one:  ") +
      c.cyan('subtally add --name Netflix --cost 15.49 --cycle monthly --category Streaming')
  );
  console.log("");
}

function help() {
  console.log(`${LOGO}  ${c.dim("— private subscription & bill tracker")}

${c.bold("Usage")}
  subtally <command> [options]

${c.bold("Commands")}
  add        Add a subscription
  list       List all subscriptions, sorted by next renewal
  summary    Monthly/yearly totals, category breakdown, upcoming renewals
  remove     Remove a subscription by id
  help       Show this help

${c.bold("add options")}
  --name       Name (required)            e.g. --name "Spotify"
  --cost       Price per cycle (required) e.g. --cost 11.99
  --cycle      weekly|monthly|quarterly|yearly (default monthly)
  --category   Grouping label (default Other)
  --start      Anchor billing date YYYY-MM-DD (default today)

${c.bold("Examples")}
  subtally add --name Netflix --cost 15.49 --category Streaming --start 2026-07-02
  subtally summary
  subtally remove a1b2c3

${c.dim("Data is stored locally at ~/.subtally/subs.json — no account, no cloud.")}
`);
}

function main() {
  const { cmd, positionals, flags } = parseArgs(process.argv.slice(2));
  const store = load();
  switch (cmd) {
    case "add":
      return cmdAdd(store, flags);
    case "remove":
    case "rm":
      return cmdRemove(store, positionals);
    case "list":
    case "ls":
      return cmdList(store);
    case "summary":
    case "sum":
      return cmdSummary(store);
    case "help":
    case "--help":
    case "-h":
      return help();
    default:
      console.error(c.red(`Unknown command "${cmd}"`));
      help();
      process.exit(1);
  }
}

main();
