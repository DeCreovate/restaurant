/** The only file that talks to Paystack. The secret key never leaves the server. */
const API = "https://api.paystack.co";

async function paystackFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set.");

  const response = await fetch(`${API}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  });
  const body = (await response.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!response.ok || !body?.status || !body.data) {
    throw new Error(`Paystack request failed (${response.status}): ${body?.message ?? "no message"}`);
  }
  return body.data;
}

export function initializeTransaction(input: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  orderNumber: string;
}) {
  return paystackFetch<{ authorization_url: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: { order_number: input.orderNumber },
    }),
  });
}

export type VerifiedTransaction = {
  status: string;
  reference: string;
  amount: number;
  requested_amount?: number;
  currency: string;
  channel?: string;
  gateway_response?: string;
  paid_at?: string | null;
};

export function verifyTransaction(reference: string) {
  return paystackFetch<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}
