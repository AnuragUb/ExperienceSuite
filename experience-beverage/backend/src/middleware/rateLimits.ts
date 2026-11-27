import rateLimit from "express-rate-limit";

function limited(limit: number) {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    validate: { trustProxy: false },
    message: { error: { code: "RATE_LIMITED", message: "Too many requests" } },
  });
}

export const generalLimiter = limited(120);
export const registerLimiter = limited(10);
export const loginLimiter = limited(5);
export const orderLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  keyGenerator: (req) => {
    const device = req.header("x-device-id");
    if (device) return device;
    const forwarded = req.header("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || "local";
  },
  message: { error: { code: "RATE_LIMITED", message: "Too many requests" } },
});
