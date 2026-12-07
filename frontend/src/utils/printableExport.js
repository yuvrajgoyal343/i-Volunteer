// printableExport.js — Zero-dependency high-DPI Canvas PNG export for certificates & receipts

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function triggerCanvasDownload(canvas, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function renderCertificateCanvas({
  certificateId,
  issueDate,
  eyebrow,
  recipientName,
  subtitleLine,
  statement,
  metrics,
  coordinatorTitle,
  coordinatorSub,
  sealTop,
  sealBottom
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(48, 48, canvas.width - 96, 150);

  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, canvas.width - 108, canvas.height - 108);

  ctx.fillStyle = '#059669';
  ctx.fillRect(96, 84, 56, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('iV', 124, 121);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('iVolunteer', 172, 110);
  ctx.fillStyle = '#475569';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Chandigarh Tricity & Punjab Community Registry', 172, 138);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`CERT ID: ${certificateId}`, canvas.width - 96, 110);
  ctx.fillStyle = '#475569';
  ctx.font = '17px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Issued: ${issueDate}`, canvas.width - 96, 138);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#059669';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(eyebrow, canvas.width / 2, 275);

  ctx.fillStyle = '#475569';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('This is proudly presented to', canvas.width / 2, 330);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(recipientName || 'iVolunteer Member', canvas.width / 2, 408);

  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(420, 434);
  ctx.lineTo(canvas.width - 420, 434);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitleLine, canvas.width / 2, 472);

  ctx.fillStyle = '#1E293B';
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  const nextY = wrapCanvasText(ctx, statement, canvas.width / 2, 540, 1140, 36);

  const boxWidth = 340;
  const gap = 40;
  const startX = (canvas.width - (metrics.length * boxWidth + (metrics.length - 1) * gap)) / 2;
  const boxY = Math.max(nextY + 34, 670);

  metrics.forEach((m, idx) => {
    const x = startX + idx * (boxWidth + gap);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x, boxY, boxWidth, 128);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, boxY, boxWidth, 128);

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(m.value, x + boxWidth / 2, boxY + 60);

    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(m.label, x + boxWidth / 2, boxY + 98);
  });

  ctx.textAlign = 'left';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 960);
  ctx.lineTo(460, 960);
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(coordinatorTitle, 120, 992);
  ctx.fillStyle = '#64748B';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.fillText(coordinatorSub, 120, 1018);

  ctx.beginPath();
  ctx.arc(canvas.width / 2, 968, 56, 0, Math.PI * 2);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(sealTop, canvas.width / 2, 964);
  ctx.fillText(sealBottom, canvas.width / 2, 986);

  ctx.textAlign = 'right';
  ctx.strokeStyle = '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(canvas.width - 460, 960);
  ctx.lineTo(canvas.width - 120, 960);
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Verified Registry Record', canvas.width - 120, 992);
  ctx.fillStyle = '#64748B';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.fillText(certificateId, canvas.width - 120, 1018);

  triggerCanvasDownload(canvas, `iVolunteer-${certificateId}.png`);
}

export function downloadCertificatePng({
  certificateId,
  issueDate,
  recipientName,
  volunteerId,
  city,
  drive,
  volSub
}) {
  const statement = drive
    ? `In recognition of dedicated community service and verified participation in "${drive.driveTitle}" organized by ${drive.organizer || 'iVolunteer Social Welfare Network'} at ${drive.location || 'Chandigarh Tricity'} on ${drive.date}.`
    : `In recognition of sustained commitment, compassion, and verified volunteer service supporting local shelters, food drives, and educational initiatives across Chandigarh Tricity & Punjab since ${volSub?.joinedDate || '2026'}.`;

  const metrics = drive
    ? [
        { label: 'VERIFIED SERVICE HOURS', value: `${drive.hoursLogged} hrs` },
        { label: 'DRIVE DATE', value: drive.date || issueDate },
        { label: 'VERIFICATION STATUS', value: 'Verified' }
      ]
    : [
        { label: 'TOTAL HOURS LOGGED', value: `${volSub?.hoursContributed ?? 0} hrs` },
        { label: 'DRIVES ATTENDED', value: `${volSub?.drivesAttended ?? 0}` },
        { label: 'BADGES EARNED', value: `${volSub?.badges?.length ?? 0}` }
      ];

  renderCertificateCanvas({
    certificateId,
    issueDate,
    eyebrow: drive ? 'CERTIFICATE OF DRIVE PARTICIPATION' : 'CERTIFICATE OF COMMUNITY IMPACT',
    recipientName,
    subtitleLine: `Volunteer ID: ${volunteerId || 'Active Volunteer'}${city ? `  •  ${city}` : ''}`,
    statement,
    metrics,
    coordinatorTitle: 'Program Coordinator',
    coordinatorSub: 'iVolunteer Community Verification Desk',
    sealTop: 'VERIFIED',
    sealBottom: '2026'
  });
}

export function downloadDonorCertificatePng({
  certificateId,
  issueDate,
  recipientName,
  city,
  totalDonations,
  deliveredCount,
  ngoCount
}) {
  renderCertificateCanvas({
    certificateId,
    issueDate,
    eyebrow: '5+ DONATIONS MILESTONE CERTIFICATE',
    recipientName,
    subtitleLine: `Verified Donor Recognition${city ? `  •  ${city}` : ''}`,
    statement: `In grateful appreciation of completing ${totalDonations} material donations through iVolunteer, uplifting families, children, and elderly residents across verified NGOs and shelters in Chandigarh Tricity & Punjab.`,
    metrics: [
      { label: 'DONATIONS COMPLETED', value: `${totalDonations}` },
      { label: 'DELIVERED TO NGOS', value: `${deliveredCount}` },
      { label: 'NGOS SUPPORTED', value: `${ngoCount}` }
    ],
    coordinatorTitle: 'Donor Relations Desk',
    coordinatorSub: 'iVolunteer Material Aid Registry',
    sealTop: '5+ DONOR',
    sealBottom: '2026'
  });
}

export function downloadReceiptPng({
  receiptNo,
  issueDate,
  donor,
  donation,
  ngoDetails,
  typeLabel,
  statusLabel
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(40, 40, canvas.width - 80, 180);

  ctx.fillStyle = '#059669';
  ctx.fillRect(88, 86, 56, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('iV', 116, 123);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText('iVolunteer', 164, 112);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Material Donation Acknowledgment Slip', 164, 142);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(receiptNo, canvas.width - 88, 112);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '17px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Issued: ${issueDate}`, canvas.width - 88, 142);

  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(88, 260, canvas.width - 176, 86);
  ctx.strokeStyle = '#A7F3D0';
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 260, canvas.width - 176, 86);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('DONATION REFERENCE', 116, 294);
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(donation.donationRef || '—', 116, 326);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#065F46';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('CURRENT STATUS', canvas.width - 116, 294);
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(statusLabel, canvas.width - 116, 326);

  const drawInfoBlock = (title, lines, x, y, width) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(title, x, y);

    let lineY = y + 34;
    ctx.fillStyle = '#0F172A';
    lines.forEach((item, idx) => {
      ctx.font = idx === 0 ? 'bold 22px system-ui, -apple-system, sans-serif' : '18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = idx === 0 ? '#0F172A' : '#334155';
      lineY = wrapCanvasText(ctx, item, x, lineY, width, 28);
      lineY += 4;
    });
    return lineY;
  };

  const donorY = drawInfoBlock(
    'DONOR DETAILS',
    [
      donor?.name || 'Donor',
      donor?.email || '',
      donor?.phone ? `Phone: ${donor.phone}` : '',
      `Pickup: ${donation.pickupAddress || 'Chandigarh Tricity'}`
    ].filter(Boolean),
    88,
    400,
    470
  );

  const ngoY = drawInfoBlock(
    'BENEFICIARY ORGANISATION',
    [
      donation.ngoName || 'Verified Partner NGO',
      ngoDetails ? `${ngoDetails.address}, ${ngoDetails.city}` : 'Chandigarh Tricity & Punjab',
      ngoDetails?.verificationDetails || 'Verified Partner Registry'
    ],
    630,
    400,
    480
  );

  let tableY = Math.max(donorY, ngoY) + 46;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(88, tableY, canvas.width - 176, 54);
  ctx.strokeStyle = '#CBD5E1';
  ctx.strokeRect(88, tableY, canvas.width - 176, 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('CATEGORY', 112, tableY + 33);
  ctx.fillText('ITEM DESCRIPTION', 310, tableY + 33);
  ctx.textAlign = 'right';
  ctx.fillText('QUANTITY', canvas.width - 112, tableY + 33);

  tableY += 54;
  ctx.strokeStyle = '#E2E8F0';
  ctx.strokeRect(88, tableY, canvas.width - 176, 170);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(typeLabel, 112, tableY + 46);

  ctx.fillStyle = '#0F172A';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  wrapCanvasText(ctx, donation.description, 310, tableY + 46, 510, 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(donation.quantity || '1 unit', canvas.width - 112, tableY + 46);

  const metaY = tableY + 230;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Pledge Date: ${donation.date || issueDate}`, 88, metaY);
  ctx.fillText(`Last Status Update: ${donation.lastUpdated || donation.date || issueDate}`, 440, metaY);

  const advY = metaY + 60;
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(88, advY, canvas.width - 176, 118);
  ctx.strokeStyle = '#FCD34D';
  ctx.strokeRect(88, advY, canvas.width - 176, 118);
  ctx.fillStyle = '#92400E';
  ctx.font = 'bold 17px system-ui, -apple-system, sans-serif';
  ctx.fillText('Material Donation Acknowledgment Notice', 112, advY + 36);
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  wrapCanvasText(
    ctx,
    'This acknowledgment confirms non-cash material items pledged or collected via iVolunteer for verified partner NGOs. It does not constitute a monetary Section 80G tax receipt.',
    112,
    advY + 66,
    canvas.width - 224,
    24
  );

  ctx.strokeStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.moveTo(88, 1340);
  ctx.lineTo(canvas.width - 88, 1340);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('iVolunteer Logistics & Verification Desk', 88, 1380);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#059669';
  ctx.fillText('VERIFIED ACKNOWLEDGMENT', canvas.width - 88, 1380);

  triggerCanvasDownload(canvas, `iVolunteer-Receipt-${donation.donationRef || 'Slip'}.png`);
}
