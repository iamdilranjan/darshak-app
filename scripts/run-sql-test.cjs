// Runs a SQL test file (see supabase/tests) against DATABASE_URL from .env.local and
// prints its RESULT line. The tests roll themselves back, so nothing is kept.
//   node scripts/run-sql-test.cjs supabase/tests/security.sql
const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/run-sql-test.cjs <file.sql>");
  process.exit(1);
}
const env = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf8");
const url = /^DATABASE_URL=(.+)$/m.exec(env)?.[1]?.trim();
if (!url) {
  console.error("DATABASE_URL is not set in .env.local.");
  process.exit(1);
}

(async () => {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
    try {
      await client.connect();
      await client.query(fs.readFileSync(file, "utf8"));
      console.log("The test finished without a RESULT line.");
      process.exitCode = 1;
      return;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.startsWith("RESULT")) {
        console.log(msg);
        process.exitCode = msg.startsWith("RESULT PASS") ? 0 : 1;
        return;
      }
      console.log(`attempt ${attempt}: ${msg}`);
    } finally {
      await client.end().catch(() => {});
    }
  }
  process.exitCode = 1;
})();
