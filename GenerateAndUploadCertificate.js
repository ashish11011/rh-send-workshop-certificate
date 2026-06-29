const { PDFDocument, rgb, StandardFonts } = require("pdf-lib");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// ── Config ─────────────────────────────────────────────────────────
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
 * Generates a certificate PDF and uploads it directly to S3.
 *
 * @param {string} name  - The recipient's name to print on the certificate.
 * @param {string} slug  - The verification slug appended to the base URL and used as filename.
 * @param {string} [folder="certificates"] - S3 folder/prefix to upload into.
 * @returns {Promise<{ uploadUrl: string, url: string }>}
 */
async function generateAndUploadCertificate(name, slug, folder = "certificates") {
  const TEMPLATE_PATH = path.join(__dirname, "semtech_cert.pdf");

  // Load the PDF template
  const templateBytes = fs.readFileSync(TEMPLATE_PATH);
  const pdfDoc = await PDFDocument.load(templateBytes);

  // Embed font
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Get first page
  const firstPage = pdfDoc.getPages()[0];
  const { width, height } = firstPage.getSize();

  // ── Name ──────────────────────────────────────────────────────────────────
  const nameSize = 24;
  const nameWidth = font.widthOfTextAtSize(name, nameSize);

  firstPage.drawText(name, {
    x: width / 2 - nameWidth / 2,
    y: height / 2 + 34,
    size: nameSize,
    font,
    color: rgb(0.133, 0.133, 0.133),
  });

  // ── Save PDF to Buffer ────────────────────────────────────────────────────
  const pdfBytes = await pdfDoc.save();

  // ── Upload to S3 ──────────────────────────────────────────────────────────
  const key = `${folder}/${slug}.pdf`;
  const fileType = "application/pdf";

  const command = new PutObjectCommand({
    Bucket: AWS_BUCKET,
    Key: key,
    ContentType: fileType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
  const finalUrl = `https://${AWS_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;

  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": fileType,
      "Content-Disposition": `attachment; filename="${slug}.pdf"`,
    },
    body: pdfBytes,
  });

  if (!response.ok) {
    throw new Error(
      `S3 upload failed: ${response.status} ${response.statusText}`,
    );
  }

  console.log(`✅  Generated & Uploaded → ${finalUrl}`);

  return { uploadUrl, url: finalUrl };
}

module.exports = { generateAndUploadCertificate };
