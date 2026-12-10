import nodemailer, { type SendMailOptions } from "nodemailer";

/**
 * Use SMTP when the API is hosted outside Replit. Returns null when SMTP has
 * not been configured so the existing Replit Gmail connector can be used.
 */
export async function sendSmtpIfConfigured(
  message: SendMailOptions,
): Promise<string | null> {
  const host = process.env.SMTP_HOST?.trim();
  const portValue = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.MAIL_FROM?.trim();

  if (!host && !portValue && !user && !password && !from) {
    if (process.env.REPL_ID) return null;
    throw new Error(
      "SMTP settings are required outside Replit. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and MAIL_FROM.",
    );
  }
  if (!host || !portValue || !user || !password || !from) {
    throw new Error(
      "SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and MAIL_FROM must all be set.",
    );
  }

  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port.");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });
  const result = await transporter.sendMail({ ...message, from });
  if (!result.messageId) {
    throw new Error("SMTP accepted the email but returned no message ID.");
  }
  return result.messageId;
}
