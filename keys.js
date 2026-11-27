const { PREFIX, json, requireAdmin, redis, makeKey } = require("../_lib");

module.exports = async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) return json(res, 405, { error: "Method not allowed" });
  if (!requireAdmin(req, res)) return;
  try {
    if (req.method === "POST") {
      const hours = Number(req.body && req.body.hours);
      const count = Number(req.body && req.body.count);
      const note = String((req.body && req.body.note) || "").slice(0, 100);
      if (!Number.isInteger(hours) || hours < 1 || hours > 8760) return json(res, 400, { error: "hours must be an integer from 1 to 8760" });
      if (!Number.isInteger(count) || count < 1 || count > 50) return json(res, 400, { error: "count must be an integer from 1 to 50" });
      const createdAt = Date.now();
      const expiresAt = createdAt + hours * 60 * 60 * 1000;
      const keys = [];
      for (let i = 0; i < count; i++) {
        const key = makeKey();
        const record = { key, hours, note, createdAt, expiresAt, active: true };
        await redis(["SET", PREFIX + key, JSON.stringify(record), "EX", String(hours * 3600)]);
        await redis(["SADD", PREFIX + "index", key]);
        keys.push(record);
      }
      return json(res, 201, { success: true, keys });
    }

    const members = await redis(["SMEMBERS", PREFIX + "index"]) || [];
    const records = [];
    for (const key of members.slice(0, 500)) {
      const raw = await redis(["GET", PREFIX + key]);
      if (!raw) continue;
      try { records.push(JSON.parse(raw)); } catch {}
    }
    records.sort((a, b) => b.createdAt - a.createdAt);
    return json(res, 200, { success: true, count: records.length, keys: records });
  } catch (error) {
    return json(res, 500, { error: error.message || "Internal server error" });
  }
};