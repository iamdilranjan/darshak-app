// Calls one of the app's cron endpoints. For hosts whose scheduler runs a script
// instead of calling a URL (Hostinger: Advanced → Cron Jobs → Node.js):
//
//   scripts/cron.mjs automations   every 15 minutes: sends due summaries and alerts
//   scripts/cron.mjs sync          every hour: refreshes connected reports
//
// Needs NEXT_PUBLIC_APP_URL (the live address) and CRON_SECRET in the environment.
const job = process.argv[2];
if (job !== "automations" && job !== "sync") {
  console.error('Usage: node scripts/cron.mjs automations|sync');
  process.exit(1);
}

const base = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
const secret = process.env.CRON_SECRET;
if (!base || !secret) {
  console.error("NEXT_PUBLIC_APP_URL and CRON_SECRET must be set.");
  process.exit(1);
}

// exitCode rather than process.exit(): exiting while fetch's sockets close can crash Node.
try {
  const res = await fetch(`${base}/api/cron/${job}`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(280_000),
  });
  const body = await res.text();
  console.log(`${new Date().toISOString()} ${job} → ${res.status} ${body.slice(0, 300)}`);
  process.exitCode = res.ok ? 0 : 1;
} catch (e) {
  console.error(`Couldn't reach ${base}: ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
}
