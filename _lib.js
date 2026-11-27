const PREFIX = "phantom:license:";

function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify(body));
}

function requireAdmin(req, res) {
  const expected = process.env.ADMIN_TOKEN;
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!expected || expected.length < 24 || supplied !== expected) {
    json(res, 401, { error: "Unauthorized" });
    return false;
  }
  return true;
}

async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Database is not configured. Set Upstash Redis URL and token.");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command)
  });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error || "Database request failed");
  return data.result;
}

function makeKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = require("crypto").randomBytes(16);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += alphabet[bytes[i] % alphabet.length];
  return `PHANTOM-${s.slice(0,4)}-${s.slice(4,8)}-${s.slice(8,12)}-${s.slice(12,16)}`;
}

module.exports = { PREFIX, json, requireAdmin, redis, makeKey };