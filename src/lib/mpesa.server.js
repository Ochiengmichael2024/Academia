import { secrets } from "base44:runtime";

export const ACCESS_AMOUNT = 100;

// A missing secret store must never break a page, so every read is optional.
function secret(name) {
  try {
    return secrets.get(name);
  } catch {
    return undefined;
  }
}

export function mpesaConfig() {
  const env = String(secret("MPESA_ENV") || "sandbox").toLowerCase();
  const config = {
    env,
    baseUrl: env === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
    consumerKey: secret("MPESA_CONSUMER_KEY"),
    consumerSecret: secret("MPESA_CONSUMER_SECRET"),
    shortcode: secret("MPESA_SHORTCODE"),
    passkey: secret("MPESA_PASSKEY"),
    callbackUrl: secret("MPESA_CALLBACK_URL"),
  };
  config.configured = Boolean(
    config.consumerKey && config.consumerSecret && config.shortcode && config.passkey && config.callbackUrl,
  );
  return config;
}

export function normalizePhone(input) {
  const digits = String(input ?? "").replace(/\D/g, "");
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  if (/^0(7|1)\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^(7|1)\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

// Daraja validates the password against Nairobi time, so the timestamp is built in EAT.
function nairobiTimestamp() {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

async function accessToken(config) {
  const basic = btoa(`${config.consumerKey}:${config.consumerSecret}`);
  const res = await fetch(`${config.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${basic}` },
  });
  if (!res.ok) throw new Error(`M-Pesa authentication failed (${res.status})`);
  const data = await res.json();
  if (!data?.access_token) throw new Error("M-Pesa did not return an access token");
  return data.access_token;
}

export async function stkPush(config, { phone, amount, reference, description }) {
  const token = await accessToken(config);
  const timestamp = nairobiTimestamp();
  const password = btoa(`${config.shortcode}${config.passkey}${timestamp}`);

  const res = await fetch(`${config.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: config.shortcode,
      PhoneNumber: phone,
      CallBackURL: config.callbackUrl,
      AccountReference: reference,
      TransactionDesc: description,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || String(data?.ResponseCode) !== "0") {
    throw new Error(data?.errorMessage || data?.ResponseDescription || "M-Pesa rejected the request");
  }
  return { checkoutRequestId: data.CheckoutRequestID, merchantRequestId: data.MerchantRequestID };
}

export async function stkQuery(config, checkoutRequestId) {
  const token = await accessToken(config);
  const timestamp = nairobiTimestamp();
  const password = btoa(`${config.shortcode}${config.passkey}${timestamp}`);

  const res = await fetch(`${config.baseUrl}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });
  return res.json().catch(() => ({}));
}

const PENDING_CODES = new Set(["1037", "500.001.1001", "500.001.1002"]);

async function setStatus(base44, payment, patch) {
  if (payment.status === "successful") return payment;
  return base44.asServiceRole.entities.Payment.update(payment.id, patch);
}

// The transaction is only ever marked successful from Safaricom's authenticated
// status query, never from a client response.
export async function verifyPaymentRecord(base44, payment) {
  const config = mpesaConfig();
  if (!payment || payment.status !== "pending" || !payment.checkout_request_id || !config.configured) return payment;

  let result;
  try {
    result = await stkQuery(config, payment.checkout_request_id);
  } catch {
    return payment;
  }

  const code = String(result?.ResultCode ?? result?.errorCode ?? "");
  if (code === "0") {
    return setStatus(base44, payment, {
      status: "successful",
      paid_at: payment.paid_at || new Date().toISOString(),
      result_desc: result?.ResultDesc || "Payment confirmed",
    });
  }
  if (PENDING_CODES.has(code)) return payment;
  if (code === "1032") {
    return setStatus(base44, payment, { status: "cancelled", result_desc: result?.ResultDesc || "Cancelled on the phone" });
  }
  if (!code) return payment;
  return setStatus(base44, payment, {
    status: "failed",
    result_desc: result?.ResultDesc || result?.errorMessage || "Payment failed",
  });
}