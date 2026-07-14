<p align="center">
  <img src="logo.svg" width="96" height="96" alt="subtally logo">
</p>

<h1 align="center">subtally</h1>

<p align="center">
  A private, local-first subscription &amp; recurring-bill tracker for your terminal.<br>
  <em>Know exactly what you pay every month — no account, no cloud, no spreadsheet.</em>
</p>

<p align="center">
  <img src="screenshot.png" width="720" alt="subtally listing subscriptions and a spending summary in the terminal">
</p>

---

## What it is

subtally is a tiny command-line tool that keeps track of the things you pay for on a
schedule — streaming, software, the gym, that newsletter you forgot about — and tells you
what they actually cost. It normalizes every plan to a true monthly and yearly figure,
breaks your spend down by category, and warns you about renewals coming up so nothing
surprises you.

Everything lives in a single JSON file on your own machine (`~/.subtally/subs.json`).
There is no sign-up, no telemetry, and nothing leaves your computer.

## Who it's for

- People who suspect their subscriptions add up to more than they think — and want the real number.
- Freelancers and indie founders tracking business tools as a deductible expense.
- Anyone who prefers a fast keyboard-driven tool over yet another web dashboard.
- Privacy-minded folks who don't want their spending habits sitting on someone else's server.

## Features

- **True cost normalization** — weekly, monthly, quarterly, and yearly plans are all
  converted to comparable monthly and yearly totals.
- **Category breakdown** — see where the money goes, sorted high-to-low with inline bars.
- **Renewal radar** — a running list of what's charging you in the next two weeks.
- **Sorted list view** — every subscription ordered by whichever renews next.
- **Local & private** — plain JSON on disk, portable and easy to back up or version.
- **Zero dependencies at runtime** — just Node. No database, no network calls.

## Install

Requires Node.js 18+.

```bash
git clone https://github.com/brod-dev/subtally.git
cd subtally
npm install
npm run build
npm link      # optional: puts `subtally` on your PATH
```

Without `npm link`, run it as `node dist/cli.js <command>`.

## Usage

```bash
# Add a few subscriptions
subtally add --name Netflix --cost 15.49 --cycle monthly --category Streaming --start 2026-07-18
subtally add --name Notion  --cost 96    --cycle yearly  --category Productivity
subtally add --name Gym     --cost 39    --cycle monthly --category Fitness

# See everything, sorted by next renewal
subtally list

# The big picture: monthly/yearly totals, categories, upcoming charges
subtally summary

# Drop one by its id (shown in `list`)
subtally remove a1b2c3
```

### `add` options

| Flag | Meaning | Default |
|------|---------|---------|
| `--name` | Subscription name (required) | — |
| `--cost` | Price per billing cycle (required) | — |
| `--cycle` | `weekly` \| `monthly` \| `quarterly` \| `yearly` | `monthly` |
| `--category` | Grouping label | `Other` |
| `--start` | Anchor billing date `YYYY-MM-DD` | today |

## Where your data lives

By default: `~/.subtally/subs.json`. Point it somewhere else — a synced folder, a repo,
a USB stick — with an environment variable:

```bash
SUBTALLY_FILE=~/Dropbox/subtally.json subtally summary
```

## Development

```bash
npm test        # run the unit test suite
npm run build   # compile TypeScript to dist/
```

## License

MIT — see [LICENSE](LICENSE).
