const express = require("express");
const router = express.Router();
const supabase = require("./config/supabase.config");

// POST /auth/signup - User signup
router.post("/signup", async (req, res) => {
  const { email, password } = req.body;

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(201).json({ message: "User signed up successfully", data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /auth/login - User login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.status(200).json({ message: "User logged in successfully", data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /auth/google - User signup/login with Google
router.get("/google", async (req, res) => {
  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    res.redirect(data.url);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
