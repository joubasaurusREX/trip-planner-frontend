// Applies db/schema.sql to the Neon database in DATABASE_URL.
// Usage (from api/): npm run db:schema
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const fs = require("fs");
const path = require("path");
const { Pool } = require("@neondatabase/serverless");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in api/.env");
  }
  const schemaPath = path.join(__dirname, "..", "..", "db", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(schema);
    const { rows } = await pool.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name IN ('trips', 'locations', 'trip_users', 'bookings')
      ORDER BY table_name
    `);
    console.log("Schema applied. Tables:", rows.map((r) => r.table_name).join(", "));
    console.log(
      "If you added or changed tables, refresh the Data API schema cache:\n" +
        "  Neon Console > your project > Data API > Refresh schema cache"
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Failed to apply schema:", err.message);
  process.exit(1);
});
