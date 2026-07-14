// Local JSON persistence. Data lives in ~/.subtally/subs.json by default,
// overridable with SUBTALLY_FILE for testing or portable setups.

import { homedir } from "node:os";
import { join } from "node:path";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import type { Subscription } from "./core.js";

export interface Store {
  currency: string;
  subs: Subscription[];
}

export function dataFile(): string {
  return (
    process.env.SUBTALLY_FILE ?? join(homedir(), ".subtally", "subs.json")
  );
}

export function load(file = dataFile()): Store {
  if (!existsSync(file)) return { currency: "$", subs: [] };
  try {
    const raw = JSON.parse(readFileSync(file, "utf8"));
    return { currency: raw.currency ?? "$", subs: raw.subs ?? [] };
  } catch {
    throw new Error(`Could not read data file at ${file} (corrupted JSON?)`);
  }
}

export function save(store: Store, file = dataFile()): void {
  const dir = join(file, "..");
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(store, null, 2) + "\n", "utf8");
}
