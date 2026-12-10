import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { sendSmtpIfConfigured } from "./smtp-delivery";

const bookingNotificationRecipient = "gogacab@ahmedabadairporttaxi.com";
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

type BookingEmailDetails = {
  tripType: string;
  pickup: string;
  destination: string;
  travelDate: Date;
  travelTime: string;
  passengers: number;
  vehicle: string;
  customerName: string;
  mobile: string;
  whatsappNumber: string;
  notes?: string;
};

function wrapBase64Lines(value: string) {
  return value.match(/.{1,76}/g)?.join("\r\n") ?? "";
}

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

function renderHtmlValue(value: string) {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}

function renderBookingEmailHtml(enquiry: BookingEmailDetails, reference: string) {
  const rows: Array<[string, string]> = [
    ["Booking reference", reference],
    ["Customer", enquiry.customerName],
    ["Phone", `+91 ${enquiry.mobile}`],
    ["WhatsApp", `+91 ${enquiry.whatsappNumber}`],
    ["Trip type", enquiry.tripType],
    ["Pickup", enquiry.pickup],
    ["Destination", enquiry.destination],
    ["Travel date", enquiry.travelDate.toISOString().slice(0, 10)],
    ["Travel time", enquiry.travelTime],
    ["Passengers", String(enquiry.passengers)],
    ["Vehicle", enquiry.vehicle],
  ];

  if (enquiry.notes?.trim()) {
    rows.push(["Notes", enquiry.notes.trim()]);
  }

  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="width:38%;border:1px solid #d8dde3;padding:11px 12px;background:#f8fafc;color:#4e5c69;font-size:14px;font-weight:600;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="border:1px solid #d8dde3;padding:11px 12px;color:#253447;font-size:14px;line-height:1.55;vertical-align:top;">${renderHtmlValue(value)}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f1f3f6;font-family:Arial,Helvetica,sans-serif;color:#253447;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f1f3f6;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="620" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:620px;background:#ffffff;border:1px solid #e4e8ed;">
            <tr>
              <td align="center" style="padding:22px 20px 16px;background:#ffffff;">
                <img src="cid:kingno1-logo" width="260" alt="KINGNO1.com Taxi Service Provider" style="display:block;width:260px;max-width:100%;height:auto;border:0;">
                <div style="padding-top:12px;color:#667483;font-size:11px;font-weight:700;letter-spacing:2px;">BOOKING ENQUIRY</div>
              </td>
            </tr>
            <tr>
              <td style="height:4px;background:#f2ad16;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:25px 24px 12px;text-align:center;">
                <h1 style="margin:0 0 10px;color:#18334d;font-size:22px;line-height:1.35;font-weight:700;">New Taxi Booking Inquiry</h1>
                <p style="margin:0;color:#15958d;font-size:15px;line-height:1.65;">A new booking request was received through the KINGNO1 website.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:15px 24px 24px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;">
                  ${rowsHtml}
                </table>
                <p style="margin:22px 0 0;color:#647281;font-size:14px;line-height:1.65;text-align:center;">Please contact the customer using the number above to confirm availability and route details.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 20px;background:#f7f9fb;color:#7a8794;font-size:12px;line-height:1.6;text-align:center;">
                This enquiry was submitted through KINGNO1.com.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendBookingEnquiryEmail(
  enquiry: BookingEmailDetails,
  reference: string,
): Promise<string> {
  const messageText = [
    "A new KINGNO1.com taxi booking inquiry was received.",
    `Reference: ${reference}`,
    `Customer: ${enquiry.customerName}`,
    `Mobile: +91 ${enquiry.mobile}`,
    `WhatsApp: +91 ${enquiry.whatsappNumber}`,
    `Trip type: ${enquiry.tripType}`,
    `Pickup: ${enquiry.pickup}`,
    `Destination: ${enquiry.destination}`,
    `Travel date: ${enquiry.travelDate.toISOString().slice(0, 10)}`,
    `Travel time: ${enquiry.travelTime}`,
    `Passengers: ${enquiry.passengers}`,
    `Vehicle: ${enquiry.vehicle}`,
    `Notes: ${enquiry.notes?.trim() || "None"}`,
  ].join("\n");

  const alternativeBoundary = `kingno1-alt-${randomUUID()}`;
  const relatedBoundary = `kingno1-related-${randomUUID()}`;
  const logo = await readFile(
    new URL("../../kingno1-taxi/public/kingno1-logo.png", import.meta.url),
  );
  const smtpMessageId = await sendSmtpIfConfigured({
    to: bookingNotificationRecipient,
    subject: `KINGNO1.com taxi booking inquiry ${reference}`,
    text: messageText,
    html: renderBookingEmailHtml(enquiry, reference),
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
    `To: ${bookingNotificationRecipient}`,
    `Subject: KINGNO1.com taxi booking inquiry ${reference}`,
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
    wrapBase64Lines(Buffer.from(messageText, "utf8").toString("base64")),
    `--${alternativeBoundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    wrapBase64Lines(
      Buffer.from(renderBookingEmailHtml(enquiry, reference), "utf8").toString("base64"),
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