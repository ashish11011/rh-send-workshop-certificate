import { generateAndUploadCertificate } from "./GenerateAndUploadCertificate.js";
import { sendCertificateEmail } from "./SendCertificateEmail.js";

const SENDER_EMAIL = "no-reply@rhhealthcaresimulation.com";

import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

// ── PostgreSQL Pool ──────────────────────────────────────────────────────────
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const { rows } = await db.query(
  `SELECT id, name, email FROM workshop_registration
   WHERE workshop_id = $1 AND payment_status = $2`,
  ["b4f95ab7-9ae7-46f8-8dac-bb6d299b3ec0", "completed"],
);

const participants = rows.map((row) => ({
  id: row.id,
  name: row.name,
  slug:
    row.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-") + row.id,
  email: row.email,
}));

(async () => {
  for (const { name, slug, email, id } of participants) {
    console.log(`\n── Processing: ${name} ──────────────────────`);

    // Generate PDF and upload directly to S3
    const { url: certificateUrl } = await generateAndUploadCertificate(name, slug);

    // 3. Store URL in DB + send email
    await sendCertificateEmail({
      id, // change this to the actual ID from your database
      name,
      email,
      slug: `/certificates/${slug}.pdf`,
      certificateUrl,
      senderEmail: SENDER_EMAIL,
    });

    // Add a 500ms gap before the next request
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  console.log("\n🎉  All certificates issued and emailed.");
  process.exit(0);
})();
