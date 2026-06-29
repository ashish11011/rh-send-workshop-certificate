const { SESClient, SendEmailCommand } = require("@aws-sdk/client-ses");
const { Pool } = require("pg");
require("dotenv").config();

// ── SES Client ───────────────────────────────────────────────────────────────
const sesClient = new SESClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: process.env.SES_ACCESS_KEY,
    secretAccessKey: process.env.SES_SECRET_ACCESS_KEY,
  },
});

// ── PostgreSQL Pool ──────────────────────────────────────────────────────────
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// ── Email HTML template ──────────────────────────────────────────────────────
function buildEmailHtml(name, certificateUrl) {
  return `
    <!DOCTYPE html>
    <html>
      <body style="font-family: Arial, sans-serif; color: #222; padding: 32px;">
        <h2>Congratulations, ${name}! 🎉</h2>
        <p>Your certificate has been successfully generated for SIMTECH workshop from RH Healthcare.</p>
        <p>You can download it using the link below:</p>
        <a
          href="${certificateUrl}"
          style="
            display: inline-block;
            padding: 12px 24px;
            background-color: #2f7d32;
            color: #ffffff;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
          "
        >
          Download Certificate
        </a>
        <p style="margin-top: 24px; font-size: 13px; color: #666;">
          If the button doesn't work, copy and paste this URL into your browser:<br/>
          <a href="${certificateUrl}">${certificateUrl}</a>
        </p>
      </body>
    </html>
  `;
}

/**
 * Stores the certificate URL in PostgreSQL and sends an email via SES.
 *
 * @param {object} params
 * @param {number|string} params.id       - The database ID to update.
 * @param {string} params.name            - Recipient's full name.
 * @param {string} params.email           - Recipient's email address.
 * @param {string} params.slug            - Certificate slug (used as identifier).
 * @param {string} params.certificateUrl  - Public S3 URL of the certificate PDF.
 * @param {string} params.senderEmail     - Verified SES sender address (e.g. "no-reply@simtech.com").
 *
 * @returns {Promise<{ messageId: string, dbRow: object }>}
 */
async function sendCertificateEmail({
  id,
  name,
  email,
  slug,
  certificateUrl,
  senderEmail,
}) {
  // ── Step 1: Store URL in PostgreSQL ─────────────────────────────────────────
  // Adjust the table/column names to match your schema.
  // const { rows } = await db.query(
  //   `UPDATE workshop_registration
  //    SET certificate_url = $1
  //    WHERE id = $2
  //    RETURNING *`,
  //   [
  //     certificateUrl.replace(
  //       "https://rh-healthcare.s3.ap-south-1.amazonaws.com",
  //       "",
  //     ),
  //     id,
  //   ],
  // );

  // const dbRow = rows[0];
  // console.log(`🗄️   DB saved → id: ${dbRow.id}, slug: ${dbRow.slug}`);

  // ── Step 2: Send email via SES ───────────────────────────────────────────────
  const command = new SendEmailCommand({
    Source: senderEmail,
    Destination: {
      ToAddresses: [email],
    },
    Message: {
      Subject: {
        Data: `Certificate for SIMTECH workshop from RH Healthcare, ${name}!`,
        Charset: "UTF-8",
      },
      Body: {
        Html: {
          Data: buildEmailHtml(name, certificateUrl),
          Charset: "UTF-8",
        },
        Text: {
          // Plain-text fallback for email clients that block HTML
          Data: `Hi ${name},\n\nYour certificate is ready. Download it here:\n${certificateUrl}\n\nCongratulations!`,
          Charset: "UTF-8",
        },
      },
    },
  });

  const sesResponse = await sesClient.send(command);
  const messageId = sesResponse.MessageId;

  console.log(`📧  Email sent → ${email} (SES MessageId: ${messageId})`);

  return { messageId };
}

module.exports = { sendCertificateEmail };
