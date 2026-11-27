const crypto = require("crypto");

function send(res, status, data) {
  return res.status(status).json(data);
}

function getEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error("Missing environment variable: " + name);
  return value;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function requireAdmin(req, res) {
  const expected = process.env.ADMIN_TOKEN;
  const header = req.headers.authorization || "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!expected || !supplied || !safeEqual(supplied, expected)) {
    send(res, 401, { error: "Unauthorized" });
    return false;
  }
  return true;
}

async function redis(command) {
  const url = getEnv("UPSTASH_REDIS_REST_URL").replace(/\/$/, "");
  const token = getEnv("UPSTASH_REDIS_REST_TOKEN");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });
  const data = await response.json();
  if (!response.ok || data.error) {
    throw new Error(data.error || "Redis request failed");
  }
  return data.result;
}

function makeKey() {
  const part = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return "PHANTOM-" + part() + "-" + part() + "-" + part() + "-" + part();
}

module.exports = { send, requireAdmin, redis, makeKey };
