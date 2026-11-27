const express = require("express");
const router = express.Router();
const sql = require("../config/db");
const requireAuth = require("../middleware/requireAuth");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.use(requireAuth);

// GET /trip - Trips the user owns or that are shared with them
router.get("/", async (req, res) => {
  try {
    const trips = await sql`
      SELECT t.*
      FROM trips t
      WHERE t.user_id = ${req.userId}
         OR EXISTS (
              SELECT 1 FROM trip_users tu
              WHERE tu.trip_id = t.trip_id AND tu.user_id = ${req.userId}
            )
      ORDER BY t.start_date DESC NULLS LAST
    `;
    res.status(200).json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /trip/:id - A single trip (with its locations) the user can see
router.get("/:id", async (req, res) => {
  if (!UUID_RE.test(req.params.id)) {
    return res.status(400).json({ error: "Invalid trip id" });
  }

  try {
    const [trip] = await sql`
      SELECT t.*
      FROM trips t
      WHERE t.trip_id = ${req.params.id}
        AND (
          t.user_id = ${req.userId}
          OR EXISTS (
               SELECT 1 FROM trip_users tu
               WHERE tu.trip_id = t.trip_id AND tu.user_id = ${req.userId}
             )
        )
    `;
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const locations = await sql`
      SELECT * FROM locations
      WHERE trip_id = ${trip.trip_id}
      ORDER BY order_index
    `;
    res.status(200).json({ ...trip, locations });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
