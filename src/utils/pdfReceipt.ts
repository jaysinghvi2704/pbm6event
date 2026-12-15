import { jsPDF } from 'jspdf';
import type {
  EventAgeCategory,
  ParticipantRecord,
  PortalEvent,
  RegistrationRecord,
} from '../types/portal';
import {
  calculateAgeOnEventDate,
  EVENT_DATES_DISPLAY,
  EVENT_VENUE_DISPLAY,
  formatReadableDate,
  formatTime12h,
} from './eligibility';

export function downloadRegistrationReceiptPdf(params: {
  registration: RegistrationRecord;
  participant: ParticipantRecord;
  event: PortalEvent;
  ageCategory?: EventAgeCategory | null;
}) {
  const { registration, participant, event, ageCategory } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  // Festive top ribbon bar
  const segmentWidth = pageWidth / 4;
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 0, segmentWidth, 4, 'F');
  doc.setFillColor(225, 29, 72);
  doc.rect(segmentWidth, 0, segmentWidth, 4, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(segmentWidth * 2, 0, segmentWidth, 4, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(segmentWidth * 3, 0, segmentWidth, 4, 'F');

  let y = 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text('PUSHP BAAL MELA 6.0', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  y += 6;
  doc.text('Official Participant Registration Receipt', margin, y);
  y += 5;
  doc.text(`${EVENT_DATES_DISPLAY}  |  ${EVENT_VENUE_DISPLAY}`, margin, y);

  y += 5;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);

  // Unique Registration ID Box
  y += 7;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(252, 211, 77);
  doc.roundedRect(margin, y, contentWidth, 22, 3, 3, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  doc.text('UNIQUE REGISTRATION ID', margin + 6, y + 7);

  doc.setFont('courier', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(registration.registration_code, margin + 6, y + 16);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(22, 163, 74);
  doc.text(
    `STATUS: ${String(registration.status || 'confirmed').toUpperCase()}`,
    pageWidth - margin - 6,
    y + 13,
    { align: 'right' }
  );

  const drawSectionHeading = (title: string) => {
    y += 10;
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 2.5;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  const drawFieldRow = (label: string, value: string) => {
    if (y > 272) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(value || '—', contentWidth - 52);
    doc.text(wrapped, margin + 52, y);
    y += Math.max(6, wrapped.length * 5);
  };

  const toPdfSafeText = (text: string): string =>
    text
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/×/g, 'x')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const pdfEventTitle = (() => {
    const hasDevanagari = /[\u0900-\u097F]/.test(event.name);
    if (!hasDevanagari) return toPdfSafeText(event.name);
    const beforeDevanagari = toPdfSafeText(event.name.split(/[\u0900-\u097F]/)[0] || '')
      .replace(/[-–:,\s!]+$/g, '')
      .trim();
    if (/[A-Za-z0-9]/.test(beforeDevanagari) && event.subtitle) {
      return `${beforeDevanagari} - ${toPdfSafeText(event.subtitle)}`;
    }
    if (event.subtitle && event.tagline) {
      return `${toPdfSafeText(event.subtitle)} - ${toPdfSafeText(event.tagline)}`;
    }
    return toPdfSafeText(event.subtitle || event.tagline || event.id_prefix);
  })();

  y += 20;
  drawSectionHeading('Event Details');
  drawFieldRow('Event Name', pdfEventTitle);
  if (ageCategory?.category_name || registration.category_code) {
    drawFieldRow(
      'Age Category',
      toPdfSafeText(ageCategory?.category_name || registration.category_code)
    );
  }
  drawFieldRow('Event Date', formatReadableDate(event.event_date));
  if (event.reporting_time) {
    drawFieldRow('Reporting Time', formatTime12h(event.reporting_time));
  }
  drawFieldRow('Start Time', formatTime12h(event.start_time));
  drawFieldRow('Venue', toPdfSafeText(event.venue || EVENT_VENUE_DISPLAY));

  const ageCalc = calculateAgeOnEventDate(participant.dob);
  drawSectionHeading('Participant & Guardian Details');
  drawFieldRow('Participant Name', toPdfSafeText(participant.participant_name));
  drawFieldRow('Date of Birth', formatReadableDate(participant.dob));
  if (ageCalc) {
    drawFieldRow('Age on 9 Jan 2027', ageCalc.formatted);
  }
  drawFieldRow('Parent / Guardian', toPdfSafeText(participant.parent_name));
  drawFieldRow('Mobile Number', participant.mobile);
  drawFieldRow('Address / Locality', toPdfSafeText(participant.address || '') || '-');

  const questions = event.questions || [];
  const answeredQuestions = questions.filter((q) => {
    const raw = registration.answers?.[q.question_key];
    return raw !== undefined && raw !== null && String(raw).trim() !== '';
  });
  if (answeredQuestions.length > 0) {
    drawSectionHeading('Event-Specific Responses');
    for (const q of answeredQuestions) {
      const raw = registration.answers?.[q.question_key];
      const displayVal =
        typeof raw === 'boolean' ? (raw ? 'Yes' : 'No') : String(raw ?? '-');
      drawFieldRow(toPdfSafeText(q.label), toPdfSafeText(displayVal));
    }
  }

  if (event.rules && event.rules.length > 0) {
    drawSectionHeading('Event Guidelines & Rules');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    event.rules.forEach((rule, idx) => {
      if (y > 272) {
        doc.addPage();
        y = 20;
      }
      const lines = doc.splitTextToSize(`${idx + 1}. ${toPdfSafeText(rule)}`, contentWidth);
      doc.text(lines, margin, y);
      y += lines.length * 4.5 + 1.5;
    });
  }

  const footerY = 282;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Registered on ${new Date(registration.created_at).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
    })} · Please bring this receipt to the registration desk.`,
    margin,
    footerY
  );

  doc.save(`${registration.registration_code}_Receipt.pdf`);
}
