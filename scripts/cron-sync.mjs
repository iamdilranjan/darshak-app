// Runs the "sync" cron job; see scripts/cron.mjs.
process.argv[2] = "sync";
await import("./cron.mjs");
