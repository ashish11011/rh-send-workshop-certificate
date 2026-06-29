const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// ── Config (set these in your .env) ─────────────────────────────────────────
const AWS_REGION = process.env.AWS_REGION;
const AWS_BUCKET = process.env.AWS_BUCKET;
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;

const s3Client = new S3Client({
  region: AWS_REGION,
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  },
});

/**
 * Uploads a certificate PDF to S3 using a pre-signed URL.
 *
 * @param {string} slug - The slug used to locate the local PDF and name the S3 key.
 * @param {string} [folder="certificates"] - S3 folder/prefix to upload into.
 * @returns {Promise<{ uploadUrl: string, url: string }>}
 *   uploadUrl → the pre-signed PUT URL (valid 1 hour)
 *   url       → the final public S3 URL of the file
 */
async function uploadCertificateToS3(slug, folder = "certificates") {
  const localPath = path.join(__dirname, "certificates", `${slug}.pdf`);

  if (!fs.existsSync(localPath)) {
    throw new Error(
      `Certificate not found at ${localPath}. Generate it first.`,
    );
  }

  const fileBuffer = fs.readFileSync(localPath);
  const key = `${folder}/${slug}.pdf`;
  const fileType = "application/pdf";

  // ── Step 1: Generate a pre-signed PUT URL ──────────────────────────────────
  const command = new PutObjectCommand({
    Bucket: AWS_BUCKET,
    Key: key,
    ContentType: fileType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  const finalUrl = `https://${AWS_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;

  // ── Step 2: Upload the file via HTTP PUT to the signed URL ─────────────────
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": fileType,
      "Content-Disposition": `attachment; filename="${slug}.pdf"`,
    },
    body: fileBuffer,
  });

  if (!response.ok) {
    throw new Error(
      `S3 upload failed: ${response.status} ${response.statusText}`,
    );
  }

  console.log(`☁️   Uploaded → ${finalUrl}`);

  return { uploadUrl, url: finalUrl };
}

module.exports = { uploadCertificateToS3 };
