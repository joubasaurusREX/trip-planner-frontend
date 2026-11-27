const { createRemoteJWKSet, jwtVerify } = require("jose");

const authUrl = process.env.NEON_AUTH_URL;
if (!authUrl) {
  throw new Error("NEON_AUTH_URL is not set. Add your Neon Auth URL to api/.env");
}

const JWKS = createRemoteJWKSet(new URL(`${authUrl}/.well-known/jwks.json`));
const issuer = new URL(authUrl).origin;

// Verifies the Neon Auth JWT sent as "Authorization: Bearer <token>"
// and puts the user's id on req.userId.
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing bearer token" });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer });
    if (!payload.sub) {
      return res.status(401).json({ error: "Token has no subject" });
    }
    req.userId = payload.sub;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

module.exports = requireAuth;
