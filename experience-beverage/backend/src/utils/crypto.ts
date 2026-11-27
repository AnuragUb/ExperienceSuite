import { createHmac, createHash, timingSafeEqual } from "crypto";

const STAFF_TTL_SECONDS = 60 * 60 * 12;

type StaffPayload = {
  exp: number;
  pv: string;
};

function encode(value: Buffer | string): string {
  const buffer = typeof value === "string" ? Buffer.from(value) : value;
  return buffer.toString("base64url");
}

export function passwordFingerprint(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

export function passwordsMatch(provided: string, expected: string): boolean {
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

export function hashRequest(items: { menuItemId: string; quantity: number }[]): string {
  return createHash("sha256").update(JSON.stringify(items)).digest("hex");
}

export function signStaffToken(secret: string, password: string): string {
  const payload: StaffPayload = {
    exp: Math.floor(Date.now() / 1000) + STAFF_TTL_SECONDS,
    pv: passwordFingerprint(password),
  };
  const body = encode(JSON.stringify(payload));
  const signature = encode(createHmac("sha256", secret).update(body).digest());
  return `${body}.${signature}`;
}

export function verifyStaffToken(secret: string, password: string, token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [body, signature] = parts;
  if (!body || !signature) return false;
  const expected = encode(createHmac("sha256", secret).update(body).digest());
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(actualBuffer, expectedBuffer)) return false;

  let payload: StaffPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as StaffPayload;
  } catch {
    return false;
  }
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return false;
  const current = passwordFingerprint(password);
  const claimed = Buffer.from(String(payload.pv));
  const fresh = Buffer.from(current);
  if (claimed.length !== fresh.length) return false;
  return timingSafeEqual(claimed, fresh);
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    return decodeURIComponent(part.slice(separator + 1).trim());
  }
  return undefined;
}
