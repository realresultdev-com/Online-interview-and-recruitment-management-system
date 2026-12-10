const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const env = require('../config/env');

/**
 * Generates a formal PDF offer letter using PDFKit and stores it under uploads/offers.
 */
async function generateOfferPdf({
  offerId,
  companyName,
  companyLocation,
  companyWebsite,
  candidateName,
  candidateEmail,
  roleTitle,
  salaryAmount,
  salaryCurrency,
  joiningDate,
  expiryDate,
  benefits,
  terms,
  recruiterName,
}) {
  const offersDir = path.join(env.upload.dir, 'offers');
  if (!fs.existsSync(offersDir)) {
    fs.mkdirSync(offersDir, { recursive: true });
  }

  const fileName = `offer-${offerId}-${Date.now()}.pdf`;
  const fullPath = path.join(offersDir, fileName);

  await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 55, size: 'A4' });
    const stream = fs.createWriteStream(fullPath);

    doc.pipe(stream);

    // Header
    doc
      .fontSize(20)
      .fillColor('#1e293b')
      .text(companyName || 'Hiring Company', { align: 'left' });

    if (companyLocation || companyWebsite) {
      doc
        .fontSize(10)
        .fillColor('#64748b')
        .text([companyLocation, companyWebsite].filter(Boolean).join(' | '));
    }

    doc.moveDown(1.2);
    doc
      .strokeColor('#2563eb')
      .lineWidth(2)
      .moveTo(55, doc.y)
      .lineTo(540, doc.y)
      .stroke();

    doc.moveDown(1.5);
    doc.fontSize(16).fillColor('#0f172a').text('OFFICIAL OFFER OF EMPLOYMENT', { align: 'center' });
    doc.moveDown(1.2);

    doc.fontSize(11).fillColor('#334155').text(`Date: ${new Date().toISOString().slice(0, 10)}`);
    doc.moveDown(0.6);
    doc.text(`To: ${candidateName}`);
    doc.text(`Email: ${candidateEmail}`);
    doc.moveDown(1);

    doc.text(`Dear ${candidateName},`);
    doc.moveDown(0.6);
    doc.text(
      `We are delighted to extend to you an offer of employment with ${companyName} for the position of ${roleTitle}. ` +
        `Your skills and interview performance impressed our hiring team, and we look forward to welcoming you aboard.`,
      { lineGap: 4 }
    );

    doc.moveDown(1);
    doc.fontSize(12).fillColor('#0f172a').text('Compensation & Key Terms', { underline: true });
    doc.moveDown(0.5);

    doc.fontSize(11).fillColor('#334155');
    doc.text(`• Role Title: ${roleTitle}`);
    doc.text(
      `• Annual Compensation: ${salaryCurrency || 'USD'} ${Number(salaryAmount).toLocaleString()}`
    );
    doc.text(`• Proposed Start / Joining Date: ${joiningDate}`);
    doc.text(`• Offer Valid Until: ${expiryDate}`);

    if (benefits) {
      doc.moveDown(0.8);
      doc.fontSize(12).fillColor('#0f172a').text('Benefits', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11).fillColor('#334155').text(benefits, { lineGap: 3 });
    }

    if (terms) {
      doc.moveDown(0.8);
      doc.fontSize(12).fillColor('#0f172a').text('Additional Terms & Conditions', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(11).fillColor('#334155').text(terms, { lineGap: 3 });
    }

    doc.moveDown(1.5);
    doc
      .fontSize(11)
      .fillColor('#334155')
      .text(
        `Please review and respond to this offer online via the OIRMS candidate portal on or before ${expiryDate}.`,
        { lineGap: 3 }
      );

    doc.moveDown(1.5);
    doc.text('Sincerely,');
    doc.moveDown(0.4);
    doc.fontSize(11).fillColor('#0f172a').text(recruiterName || 'Talent Acquisition Team');
    doc.fontSize(10).fillColor('#64748b').text(companyName);

    doc.end();

    stream.on('finish', resolve);
    stream.on('error', reject);
  });

  return `/uploads/offers/${fileName}`;
}

module.exports = { generateOfferPdf };
