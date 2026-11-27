const { PREFIX, json, redis } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const key = String((req.body && req.body.key) || "").trim().toUpperCase();
  if (!/^PHANTOM-[A-Z2-9]{4}(?:-[A-Z2-9]{4}){3}$/.test(key)) {
    return json(res, 200, { valid: false, reason: "invalid_key" });
  }
  try {
    const raw = await redis(["GET", PREFIX + key]);
    if (!raw) return json(res, 200, { valid: false, reason: "not_found_or_expired" });
    const record = JSON.parse(raw);
    const valid = record.active === true && Date.now() < record.expiresAt;
    return json(res, 200, {
      valid,
      reason: valid ? "active" : "expired_or_disabled",
      expiresAt: record.expiresAt
    });
  } catch (error) {
    return json(res, 500, { valid: false, error: error.message || "Validation failed" });
  }
};