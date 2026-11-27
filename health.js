const { json } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  const configured = Boolean(
    process.env.ADMIN_TOKEN &&
    process.env.ADMIN_TOKEN.length >= 24 &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  );
  return json(res, configured ? 200 : 503, {
    ok: configured,
    service: "PHANTOM standalone license API",
    databaseConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
    adminTokenConfigured: Boolean(process.env.ADMIN_TOKEN && process.env.ADMIN_TOKEN.length >= 24)
  });
};