const { send, redis } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { ok: false, error: "Method not allowed" });
  }

  const configured = Boolean(
    process.env.ADMIN_TOKEN &&
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  );

  if (!configured) {
    return send(res, 503, {
      ok: false,
      configured: false,
      message: "Required environment variables are missing"
    });
  }

  try {
    await redis(["PING"]);
    return send(res, 200, { ok: true, configured: true, redis: "connected" });
  } catch (error) {
    return send(res, 503, {
      ok: false,
      configured: true,
      redis: "error",
      message: "Redis connection failed"
    });
  }
};
