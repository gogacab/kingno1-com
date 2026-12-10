import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ReplitConnectors } from "@replit/connectors-sdk";
import type { RouteRateAccessInput } from "@workspace/api-zod";
import { sendSmtpIfConfigured } from "./smtp-delivery";

const recipient = "gogacab@ahmedabadairporttaxi.com";
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

function wrapBase64Lines(value: string) {
  return value.match(/.{1,76}/g)?.join("\r\n") ?? "";
}

function validatePageUrl(value: string, routeSlug: string) {
  const url = new URL(value);
  const hostname = url.hostname.toLowerCase();
  const allowedHost =
    hostname === "kingno1.com" ||
    hostname.endsWith(".kingno1.com") ||
    hostname.endsWith(".replit.dev") ||
    hostname.endsWith(".replit.app") ||
    hostname === "localhost" ||
    hostname === "127.0.0.1";

  if (
    !allowedHost ||
    url.protocol !== "https:" && hostname !== "localhost" && hostname !== "127.0.0.1" ||
    url.pathname.replace(/\/$/, "") !== `/${routeSlug}`
  ) {
    throw new Error("Invalid route page URL");
  }

  return url.toString();
}

function renderRouteRateEmail(input: RouteRateAccessInput, pageUrl: string) {
  const rows: Array<[string, string]> = [
    ["Phone", `+91 ${input.mobile}`],
    ["Source", input.source],
    ["Destination", input.destination],
    ["Distance", `${input.distanceKm} km`],
    ["Page URL", pageUrl],
  ];
  const informationRows = rows
    .map(([label, value]) => {
      const content =
        label === "Page URL"
          ? `<a href="${escapeHtml(value)}" style="color:#23718b;text-decoration:underline;">${escapeHtml(value)}</a>`
          : escapeHtml(value);
      return `<tr><td style="width:30%;border:1px solid #c9c9c9;padding:9px;text-align:center;color:#5f6c78;font-size:13px;">${escapeHtml(label)}</td><td style="border:1px solid #c9c9c9;padding:9px;text-align:center;color:#5f6c78;font-size:13px;">${content}</td></tr>`;
    })
    .join("");

  const fareRows = [
    ["Sedan", input.rates.sedan],
    ["Ertiga", input.rates.ertiga],
    ["Kia Carens", input.rates.kiaCarens],
    ["Innova Crysta", input.rates.innovaCrysta],
  ]
    .map(
      ([vehicle, fare]) =>
        `<tr><td style="border:1px solid #c9c9c9;padding:9px;text-align:center;color:#5f6c78;font-size:13px;">${vehicle}</td><td style="border:1px solid #c9c9c9;padding:9px;text-align:center;color:#5f6c78;font-size:13px;">₹${fare}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en"><body style="margin:0;background:#f0f2f7;font-family:Arial,Helvetica,sans-serif;color:#46525f;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f0f2f7;"><tr><td align="center" style="padding:20px 10px;">
    <table role="presentation" width="620" cellspacing="0" cellpadding="0" style="width:100%;max-width:620px;background:#fff;">
      <tr><td style="height:24px;background:#edf0f5;font-size:0;">&nbsp;</td></tr>
      <tr><td align="center" style="padding:22px 20px 12px;"><img src="cid:kingno1-logo" width="230" alt="KINGNO1 Taxi" style="display:block;max-width:100%;height:auto;border:0;"></td></tr>
      <tr><td style="padding:8px 24px 12px;text-align:center;color:#58a69d;font-size:15px;line-height:1.6;">Hi, a new route-rate request was generated at the KINGNO1 website.</td></tr>
      <tr><td style="padding:0 24px 12px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${informationRows}</table></td></tr>
      <tr><td style="padding:4px 24px 8px;color:#111;font-size:14px;font-weight:700;">One Way Taxi Rate · listed route totals</td></tr>
      <tr><td style="padding:0 24px 22px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
        <tr><th style="border:1px solid #c9c9c9;padding:9px;color:#596674;font-size:13px;font-weight:600;">Taxi Type</th><th style="border:1px solid #c9c9c9;padding:9px;color:#596674;font-size:13px;font-weight:600;">One Way Route Total</th></tr>${fareRows}
      </table><p style="margin:18px 0 0;text-align:center;color:#647281;font-size:13px;line-height:1.6;">Please contact the customer using the number above to discuss this route enquiry.</p></td></tr>
      <tr><td style="padding:14px 18px;background:#f7f8fb;text-align:center;color:#808995;font-size:12px;">This request was submitted through KINGNO1.com.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export async function sendRouteRateAccessEmail(
  input: RouteRateAccessInput,
): Promise<string> {
  const pageUrl = validatePageUrl(input.pageUrl, input.routeSlug);
  const text = [
    "A new KINGNO1.com route-rate request was received.",
    `Phone: +91 ${input.mobile}`,
    `Source: ${input.source}`,
    `Destination: ${input.destination}`,
    `Distance: ${input.distanceKm} km`,
    `Page URL: ${pageUrl}`,
    "",
    "One Way Taxi Rate — listed route totals",
    `Sedan: ₹${input.rates.sedan}`,
    `Ertiga: ₹${input.rates.ertiga}`,
    `Kia Carens: ₹${input.rates.kiaCarens}`,
    `Innova Crysta: ₹${input.rates.innovaCrysta}`,
  ].join("\n");

  const alternativeBoundary = `kingno1-alt-${randomUUID()}`;
  const relatedBoundary = `kingno1-related-${randomUUID()}`;
  const logo = await readFile(
    new URL("../../kingno1-taxi/public/kingno1-logo.png", import.meta.url),
  );
  const smtpMessageId = await sendSmtpIfConfigured({
    to: recipient,
    subject: "New route rate request — KINGNO1 Taxi",
    text,
    html: renderRouteRateEmail(input, pageUrl),
    attachments: [
      {
        filename: "kingno1-logo.png",
        content: logo,
        cid: "kingno1-logo",
      },
    ],
  });
  if (smtpMessageId) return smtpMessageId;

  const connectors = new ReplitConnectors();
  const profileResponse = await connectors.proxy(
    "google-mail",
    "/gmail/v1/users/me/profile",
  );
  if (!profileResponse.ok) {
    throw new Error(`Gmail profile lookup failed (${profileResponse.status})`);
  }

  const profile = (await profileResponse.json()) as { emailAddress?: string };
  const sender = profile.emailAddress?.trim();
  if (!sender || !emailPattern.test(sender)) {
    throw new Error("The connected Gmail account did not provide a valid sender address");
  }

  const mimeMessage = [
    `From: ${sender}`,
    `To: ${recipient}`,
    "Subject: New route rate request — KINGNO1 Taxi",
    "MIME-Version: 1.0",
    `Content-Type: multipart/related; type="multipart/alternative"; boundary="${relatedBoundary}"`,
    "",
    `--${relatedBoundary}`,
    `Content-Type: multipart/alternative; boundary="${alternativeBoundary}"`,
    "",
    `--${alternativeBoundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64Lines(Buffer.from(text, "utf8").toString("base64")),
    `--${alternativeBoundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64Lines(
      Buffer.from(renderRouteRateEmail(input, pageUrl), "utf8").toString("base64"),
    ),
    `--${alternativeBoundary}--`,
    `--${relatedBoundary}`,
    'Content-Type: image/png; name="kingno1-logo.png"',
    "Content-Transfer-Encoding: base64",
    "Content-ID: <kingno1-logo>",
    'Content-Disposition: inline; filename="kingno1-logo.png"',
    "",
    wrapBase64Lines(logo.toString("base64")),
    `--${relatedBoundary}--`,
  ].join("\r\n");

  const sendResponse = await connectors.proxy(
    "google-mail",
    "/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: { raw: Buffer.from(mimeMessage, "utf8").toString("base64url") },
    },
  );
  if (!sendResponse.ok) {
    const errorBody = (await sendResponse.json().catch(() => null)) as
      | { error?: { message?: string } }
      | null;
    throw new Error(
      `Gmail send failed (${sendResponse.status})${errorBody?.error?.message ? `: ${errorBody.error.message}` : ""}`,
    );
  }

  const sentMessage = (await sendResponse.json()) as { id?: string };
  if (!sentMessage.id) {
    throw new Error("Gmail accepted the message but did not return a message ID");
  }
  return sentMessage.id;
}
