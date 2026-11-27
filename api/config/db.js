require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const { neon } = require("@neondatabase/serverless");

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add your Neon connection string to api/.env");
}

const sql = neon(process.env.DATABASE_URL);

module.exports = sql;
