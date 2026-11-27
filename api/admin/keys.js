const { send, requireAdmin, redis, makeKey } = require("../_lib");

module.exports = async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { error: "Method not allowed" });
  }

  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "POST") {
      const hours = Number(req.body && req.body.hours);
      const count = Number(req.body && req.body.count);
      const note = String((req.body && req.body.note) || "").slice(0, 100);

      if (!Number.isInteger(hours) || hours < 1 || hours > 8760) {
        return send(res, 400, { error: "hours must be an integer from 1 to 8760" });
      }
      if (!Number.isInteger(count) || count < 1 || count > 50) {
        return send(res, 400, { error: "count must be an integer from 1 to 50" });
      }

      const created = [];
      const ttl = hours * 60 * 60;

      for (let i = 0; i < count; i++) {
        const key = makeKey();
        const record = {
          key,
          note,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + ttl * 1000).toISOString(),
          active: true
        };

        await redis(["SET", "phantom:license:" + key, JSON.stringify(record), "EX", String(ttl)]);
        await redis(["SADD", "phantom:licenses", key]);
        created.push(record);
      }

      return send(res, 201, { success: true, count: created.length, licenses: created });
    }

    const keys = await redis(["SMEMBERS", "phantom:licenses"]);
    const licenses = [];
    for (const key of (keys || []).slice(0, 500)) {
      const value = await redis(["GET", "phantom:license:" + key]);
      if (value) {
        try { licenses.push(JSON.parse(value)); } catch (_) {}
      }
    }
    return send(res, 200, { success: true, count: licenses.length, licenses });
  } catch (error) {
    return send(res, 500, { error: "License service error. Check Redis environment settings." });
  }
};
