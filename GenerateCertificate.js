const { PDFDocument, rgb, StandardFonts, PDFString } = require("pdf-lib");
const fs = require("fs");
const path = require("path");

/**
 * Generates a certificate PDF for the given name and slug.
 *
 * @param {string} name  - The recipient's name to print on the certificate.
 * @param {string} slug  - The verification slug appended to the base URL.
 * @returns {Promise<void>} Resolves when the file has been written to disk.
 */
async function generateCertificate(name, slug) {
  const BASE_URL = "https://simtech.com/verify";
  const TEMPLATE_PATH = path.join(__dirname, "semtech_cert.pdf");
  const OUTPUT_DIR = path.join(__dirname, "certificates");

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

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

  // ── Verification URL ──────────────────────────────────────────────────────
  // const verifyUrl = `${BASE_URL}/${slug}`;
  // const linkSize = 8;
  // const linkWidth = font.widthOfTextAtSize(verifyUrl, linkSize);
  // const linkX = 68;
  // const linkY = 12;

  // firstPage.drawText(verifyUrl, {
  //   x: linkX,
  //   y: linkY,
  //   size: linkSize,
  //   font,
  //   color: rgb(1, 1, 1),
  // });

  // firstPage.drawLine({
  //   start: { x: linkX, y: linkY - 1 },
  //   end: { x: linkX + linkWidth, y: linkY - 1 },
  //   thickness: 0.5,
  //   color: rgb(1, 1, 1),
  // });

  // // Clickable link annotation
  // const link = pdfDoc.context.register(
  //   pdfDoc.context.obj({
  //     Type: "Annot",
  //     Subtype: "Link",
  //     Rect: [linkX, linkY - 2, linkX + linkWidth, linkY + linkSize + 2],
  //     Border: [0, 0, 0],
  //     C: [0, 0, 0],
  //     A: {
  //       Type: "Action",
  //       S: "URI",
  //       URI: PDFString.of(verifyUrl),
  //     },
  //   }),
  // );
  // firstPage.node.addAnnot(link);

  // ── Save ──────────────────────────────────────────────────────────────────
  const pdfBytes = await pdfDoc.save();
  const outputPath = path.join(OUTPUT_DIR, `${slug}.pdf`);
  fs.writeFileSync(outputPath, pdfBytes);

  console.log(`✅  Certificate saved → ${outputPath}`);
}

module.exports = { generateCertificate };
