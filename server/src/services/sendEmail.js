// Uses Brevo's HTTPS API, because free Render services block SMTP
async function sendEmail({ to, subject, text }) {
  const { BREVO_API_KEY, MAIL_FROM } = process.env;
  if (!BREVO_API_KEY || !MAIL_FROM) throw new Error("BREVO_API_KEY or MAIL_FROM is missing");

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": BREVO_API_KEY },
    body: JSON.stringify({
      sender: { name: "DriftWatch", email: MAIL_FROM },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Email service replied ${res.status}`);
}

module.exports = sendEmail;
