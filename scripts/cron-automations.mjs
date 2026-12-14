// Runs the "automations" cron job; see scripts/cron.mjs.
process.argv[2] = "automations";
await import("./cron.mjs");
