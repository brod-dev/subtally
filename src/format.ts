// Terminal formatting helpers: colours, currency, and clean tables.

const useColor = process.env.NO_COLOR === undefined && process.stdout.isTTY !== false;

function paint(code: string, s: string): string {
  return useColor ? `\x1b[${code}m${s}\x1b[0m` : s;
}

export const c = {
  dim: (s: string) => paint("2", s),
  bold: (s: string) => paint("1", s),
  cyan: (s: string) => paint("36", s),
  green: (s: string) => paint("32", s),
  yellow: (s: string) => paint("33", s),
  magenta: (s: string) => paint("35", s),
  red: (s: string) => paint("31", s),
};

export function money(n: number, symbol = "$"): string {
  return `${symbol}${n.toFixed(2)}`;
}

export function pct(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

// visible length ignoring ANSI escape codes
function vlen(s: string): number {
  return s.replace(/\x1b\[[0-9;]*m/g, "").length;
}

function padEndV(s: string, width: number): string {
  return s + " ".repeat(Math.max(0, width - vlen(s)));
}
function padStartV(s: string, width: number): string {
  return " ".repeat(Math.max(0, width - vlen(s))) + s;
}

export interface Column {
  header: string;
  align?: "left" | "right";
}

/** Render a lightweight box table with a header rule. */
export function table(columns: Column[], rows: string[][]): string {
  const widths = columns.map((col, i) =>
    Math.max(
      vlen(col.header),
      ...rows.map((r) => vlen(r[i] ?? ""))
    )
  );
  const pad = (s: string, i: number) =>
    columns[i].align === "right"
      ? padStartV(s, widths[i])
      : padEndV(s, widths[i]);

  const line = (chars: [string, string, string]) =>
    c.dim(
      chars[0] +
        widths.map((w) => "─".repeat(w + 2)).join(chars[1]) +
        chars[2]
    );

  const headerRow =
    c.dim("│ ") +
    columns.map((col, i) => c.bold(pad(col.header, i))).join(c.dim(" │ ")) +
    c.dim(" │");

  const body = rows.map(
    (r) =>
      c.dim("│ ") +
      r.map((cell, i) => pad(cell ?? "", i)).join(c.dim(" │ ")) +
      c.dim(" │")
  );

  return [
    line(["┌", "┬", "┐"]),
    headerRow,
    line(["├", "┼", "┤"]),
    ...body,
    line(["└", "┴", "┘"]),
  ].join("\n");
}

/** A small horizontal bar built from block characters, width `w`. */
export function bar(share: number, w = 16): string {
  const filled = Math.round(share * w);
  return c.cyan("█".repeat(filled)) + c.dim("░".repeat(Math.max(0, w - filled)));
}
