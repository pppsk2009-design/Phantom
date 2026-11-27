const { send, redis } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { valid: false, error: "Method not allowed" });
  }

  const key = String((req.body && req.body.key) || "").trim().toUpperCase();
  if (!/^PHANTOM-[A-F0-9]{4}(?:-[A-F0-9]{4}){3}$/.test(key)) {
    return send(res, 400, { valid: false, error: "Invalid key format" });
  }

  try {
    const value = await redis(["GET", "phantom:license:" + key]);
    if (!value) return send(res, 200, { valid: false, reason: "not_found_or_expired" });

    let license;
    try { license = JSON.parse(value); } catch (_) {
      return send(res, 200, { valid: false, reason: "invalid_record" });
    }

    if (!license.active || Date.now() >= Date.parse(license.expiresAt)) {
      return send(res, 200, { valid: false, reason: "expired_or_inactive" });
    }

    return send(res, 200, {
      valid: true,
      expiresAt: license.expiresAt,
      note: license.note || ""
    });
  } catch (error) {
    return send(res, 503, { valid: false, error: "License service unavailable" });
  }
};
