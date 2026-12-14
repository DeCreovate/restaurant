import { createHmac, timingSafeEqual } from "node:crypto";

function sameHex(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

const sign = (secret: string, data: string) => createHmac("sha512", secret).update(data).digest("hex");

/**
 * Checks that a webhook really came from Paystack. Supports both schemes:
 * - Paystack-Signature: "t=<seconds>,v1=<key id>:<hex>" using the whsec_ signing secret
 * - x-paystack-signature (older): HMAC of the body using the secret key
 */
export function isValidWebhook(
  rawBody: string,
  headers: { signature: string | null; legacySignature: string | null },
  secrets: { webhookSecret?: string; secretKey?: string },
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (headers.signature && secrets.webhookSecret) {
    const parts = headers.signature.split(",").map((part) => part.trim());
    const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
    if (!timestamp || !(Math.abs(nowSeconds - Number(timestamp)) <= 300)) return false;

    const expected = sign(secrets.webhookSecret, `${timestamp}.${rawBody}`);
    return parts
      .filter((part) => part.startsWith("v1="))
      .some((part) => sameHex(part.slice(part.lastIndexOf(":") + 1).replace("v1=", ""), expected));
  }
  if (headers.legacySignature && secrets.secretKey) {
    return sameHex(headers.legacySignature, sign(secrets.secretKey, rawBody));
  }
  return false;
}
