import { jsPDF } from 'jspdf';
import type {
  EventAgeCategory,
  ParticipantRecord,
  PortalEvent,
  RegistrationRecord,
} from '../types/portal';
import {
  EN_TRANSLATIONS,
  HI_TRANSLATIONS,
  type AppLanguage,
} from '../i18n/translations';
import {
  getLocalizedCategoryName,
  getLocalizedEventName,
  getLocalizedEventRules,
  getLocalizedEventVenue,
  getLocalizedQuestionLabel,
  getLocalizedQuestionOption,
} from '../i18n/eventContent';
import {
  calculateAgeOnEventDate,
  EVENT_DATES_DISPLAY,
  EVENT_VENUE_DISPLAY,
  formatEventDateWithWeekday,
  formatReadableDate,
  formatTime12h,
} from './eligibility';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PX_PER_MM = 8; // ~203 DPI crisp A4 canvas
const CANVAS_WIDTH_PX = Math.round(A4_WIDTH_MM * PX_PER_MM);
const CANVAS_HEIGHT_PX = Math.round(A4_HEIGHT_MM * PX_PER_MM);
const MARGIN_MM = 18;
const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
const FONT_FAMILY = '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
const MONO_FAMILY = '"JetBrains Mono", "Noto Sans Devanagari", monospace';

function mmToPx(mm: number): number {
  return mm * PX_PER_MM;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  xMm: number,
  yMm: number,
  wMm: number,
  hMm: number,
  rMm: number,
  fillStyle: string,
  strokeStyle?: string
) {
  const x = mmToPx(xMm);
  const y = mmToPx(yMm);
  const w = mmToPx(wMm);
  const h = mmToPx(hMm);
  const r = mmToPx(rMm);

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = mmToPx(0.35);
    ctx.stroke();
  }
}

function setCanvasFont(
  ctx: CanvasRenderingContext2D,
  options: { weight?: 'normal' | 'bold' | '600' | '700'; sizePt: number; mono?: boolean }
) {
  const weight = options.weight || 'normal';
  // Convert typographic points (pt) to mm: 1pt = 0.352778mm
  const sizePx = mmToPx(options.sizePt * 0.352778);
  const family = options.mono ? MONO_FAMILY : FONT_FAMILY;
  ctx.font = `${weight} ${sizePx.toFixed(2)}px ${family}`;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthMm: number
): string[] {
  const maxWidthPx = mmToPx(maxWidthMm);
  const paragraphs = String(text || '—').split(/\r?\n/);
  const result: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      result.push('');
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidthPx) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          result.push(currentLine);
          currentLine = '';
        }
        // Handle single very long word/URL that doesn't fit on one line
        if (ctx.measureText(word).width > maxWidthPx) {
          let chunk = '';
          for (const char of word) {
            if (ctx.measureText(chunk + char).width > maxWidthPx && chunk) {
              result.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      result.push(currentLine);
    }
  }

  return result.length > 0 ? result : ['—'];
}

function getLocalizedStatus(
  status: string | undefined,
  lang: AppLanguage
): string {
  const t = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;
  const normalized = String(status || 'confirmed').toLowerCase();
  switch (normalized) {
    case 'registered':
      return t.statusRegistered;
    case 'confirmed':
      return t.statusConfirmed;
    case 'checked_in':
      return t.statusCheckedIn;
    case 'cancelled':
      return t.statusCancelled;
    case 'pending_review':
      return t.statusPendingReview;
    default:
      return String(status || t.statusConfirmed);
  }
}

export async function downloadRegistrationReceiptPdf(params: {
  registration: RegistrationRecord;
  participant: ParticipantRecord;
  event: PortalEvent;
  ageCategory?: EventAgeCategory | null;
  lang?: AppLanguage;
}): Promise<void> {
  const { registration, participant, event, ageCategory, lang = 'en' } = params;
  const t = lang === 'hi' ? HI_TRANSLATIONS : EN_TRANSLATIONS;

  if (typeof document === 'undefined') {
    throw new Error('PDF generation requires a browser environment.');
  }

  // Ensure Google Fonts (especially Noto Sans Devanagari) are ready before drawing
  if (document.fonts) {
    await document.fonts.ready;
    await Promise.allSettled([
      document.fonts.load('400 16px "Noto Sans Devanagari"'),
      document.fonts.load('700 16px "Noto Sans Devanagari"'),
      document.fonts.load('400 16px "Plus Jakarta Sans"'),
      document.fonts.load('700 16px "Plus Jakarta Sans"'),
    ]);
  }

  const pages: HTMLCanvasElement[] = [];

  const createPage = (includeTopRibbon: boolean): CanvasRenderingContext2D => {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH_PX;
    canvas.height = CANVAS_HEIGHT_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize canvas context for PDF generation.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_WIDTH_PX, CANVAS_HEIGHT_PX);
    ctx.textBaseline = 'alphabetic';

    if (includeTopRibbon) {
      const segW = CANVAS_WIDTH_PX / 4;
      const barH = mmToPx(4);
      const colors = ['#F59E0B', '#E11D48', '#0D9488', '#2563EB'];
      colors.forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect(i * segW, 0, segW + 1, barH);
      });
    }

    pages.push(canvas);
    return ctx;
  };

  let ctx = createPage(true);
  let y = 18;

  // Header Title + Registration Pass Badge
  setCanvasFont(ctx, { weight: '700', sizePt: 8.5 });
  const passBadgeWidthMm = ctx.measureText(t.pdfPassBadge).width / PX_PER_MM + 8;
  const passBadgeX = A4_WIDTH_MM - MARGIN_MM - passBadgeWidthMm;
  drawRoundedRect(ctx, passBadgeX, y - 5.2, passBadgeWidthMm, 7.2, 2, '#FFFBEB', '#F59E0B');
  ctx.fillStyle = '#B45309';
  ctx.textAlign = 'center';
  ctx.fillText(t.pdfPassBadge, mmToPx(passBadgeX + passBadgeWidthMm / 2), mmToPx(y - 0.5));
  ctx.textAlign = 'left';

  setCanvasFont(ctx, { weight: '700', sizePt: 20 });
  ctx.fillStyle = '#0F172A';
  ctx.fillText(lang === 'hi' ? t.brandName : 'PUSHP BAAL MELA 6.0', mmToPx(MARGIN_MM), mmToPx(y));

  y += 6.5;
  setCanvasFont(ctx, { weight: 'normal', sizePt: 10 });
  ctx.fillStyle = '#475569';
  ctx.fillText(t.pdfSubtitle, mmToPx(MARGIN_MM), mmToPx(y));

  y += 5.5;
  const headerVenue =
    lang === 'hi'
      ? `${t.heroDates}  |  ${EVENT_VENUE_DISPLAY}`
      : `${EVENT_DATES_DISPLAY}  |  ${EVENT_VENUE_DISPLAY}`;
  const headerVenueLines = wrapTextLines(ctx, headerVenue, CONTENT_WIDTH_MM);
  headerVenueLines.forEach((line, idx) => {
    if (idx > 0) y += 4.6;
    ctx.fillText(line, mmToPx(MARGIN_MM), mmToPx(y));
  });

  y += 5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = mmToPx(0.3);
  ctx.beginPath();
  ctx.moveTo(mmToPx(MARGIN_MM), mmToPx(y));
  ctx.lineTo(mmToPx(A4_WIDTH_MM - MARGIN_MM), mmToPx(y));
  ctx.stroke();

  // Unique Registration ID Box
  y += 7;
  drawRoundedRect(ctx, MARGIN_MM, y, CONTENT_WIDTH_MM, 23, 3, '#FFFBEB', '#FCD34D');

  setCanvasFont(ctx, { weight: '600', sizePt: 9 });
  ctx.fillStyle = '#92400E';
  ctx.fillText(t.pdfUniqueIdLabel, mmToPx(MARGIN_MM + 6), mmToPx(y + 7.5));

  setCanvasFont(ctx, { weight: '700', sizePt: 16, mono: true });
  ctx.fillStyle = '#0F172A';
  ctx.fillText(registration.registration_code, mmToPx(MARGIN_MM + 6), mmToPx(y + 16.5));

  // Status label on the right of the ID box
  const statusText = `${t.pdfStatusLabel}: ${getLocalizedStatus(
    registration.status,
    lang
  ).toUpperCase()}`;
  setCanvasFont(ctx, { weight: '700', sizePt: 9.5 });
  ctx.fillStyle =
    registration.status === 'cancelled'
      ? '#E11D48'
      : registration.status === 'pending_review'
        ? '#B45309'
        : '#16A34A';
  ctx.textAlign = 'right';
  ctx.fillText(statusText, mmToPx(A4_WIDTH_MM - MARGIN_MM - 6), mmToPx(y + 13.5));
  ctx.textAlign = 'left';

  y += 23;

  const ensurePageSpace = (neededMm: number) => {
    if (y + neededMm > 274) {
      ctx = createPage(true);
      y = 20;
    }
  };

  const drawSectionHeading = (title: string) => {
    y += 9;
    ensurePageSpace(14);
    setCanvasFont(ctx, { weight: '700', sizePt: 11 });
    ctx.fillStyle = '#0F172A';
    ctx.fillText(title, mmToPx(MARGIN_MM), mmToPx(y));
    y += 2.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = mmToPx(0.3);
    ctx.beginPath();
    ctx.moveTo(mmToPx(MARGIN_MM), mmToPx(y));
    ctx.lineTo(mmToPx(A4_WIDTH_MM - MARGIN_MM), mmToPx(y));
    ctx.stroke();
    y += 6;
  };

  const drawFieldRow = (label: string, value: string) => {
    const labelColWidth = 54;
    const valueColWidth = CONTENT_WIDTH_MM - labelColWidth;

    setCanvasFont(ctx, { weight: '700', sizePt: 9.5 });
    const labelLines = wrapTextLines(ctx, label, labelColWidth - 3);

    setCanvasFont(ctx, { weight: 'normal', sizePt: 9.5 });
    const valueLines = wrapTextLines(ctx, value || '—', valueColWidth);

    const maxLines = Math.max(labelLines.length, valueLines.length);
    const rowHeight = Math.max(6.2, maxLines * 4.9 + 1.4);
    ensurePageSpace(rowHeight);

    setCanvasFont(ctx, { weight: '700', sizePt: 9.5 });
    ctx.fillStyle = '#475569';
    labelLines.forEach((line, idx) => {
      ctx.fillText(line, mmToPx(MARGIN_MM), mmToPx(y + idx * 4.8));
    });

    setCanvasFont(ctx, { weight: 'normal', sizePt: 9.5 });
    ctx.fillStyle = '#0F172A';
    valueLines.forEach((line, idx) => {
      ctx.fillText(line, mmToPx(MARGIN_MM + labelColWidth), mmToPx(y + idx * 4.8));
    });

    y += rowHeight;
  };

  // Section 1: Event Details
  drawSectionHeading(t.pdfEventDetailsHeading);
  drawFieldRow(t.pdfEventNameLabel, getLocalizedEventName(event, lang));

  if (ageCategory?.category_name || registration.category_code) {
    drawFieldRow(
      t.pdfAgeCategoryLabel,
      getLocalizedCategoryName(
        ageCategory?.category_name || registration.category_code,
        lang
      )
    );
  }

  drawFieldRow(t.pdfEventDateLabel, formatEventDateWithWeekday(event.event_date, lang));

  if (event.reporting_time) {
    drawFieldRow(
      t.pdfReportingTimeLabel,
      formatTime12h(event.reporting_time, lang)
    );
  }

  drawFieldRow(t.pdfStartTimeLabel, formatTime12h(event.start_time, lang));
  drawFieldRow(
    t.pdfVenueLabel,
    getLocalizedEventVenue(event, lang) || EVENT_VENUE_DISPLAY
  );

  // Section 2: Participant & Guardian Details
  const ageCalc = calculateAgeOnEventDate(participant.dob, undefined, lang);
  drawSectionHeading(t.pdfParticipantHeading);
  drawFieldRow(t.pdfParticipantNameLabel, participant.participant_name);
  drawFieldRow(t.pdfDobLabel, formatReadableDate(participant.dob, lang));
  if (ageCalc) {
    drawFieldRow(t.pdfAgeOnEventLabel, ageCalc.formatted);
  }
  drawFieldRow(t.pdfParentLabel, participant.parent_name);
  drawFieldRow(t.pdfMobileLabel, participant.mobile);
  drawFieldRow(t.pdfAddressLabel, participant.address || '—');

  // Section 3: Event-Specific Responses
  const questions = event.questions || [];
  const answeredQuestions = questions.filter((q) => {
    const raw = registration.answers?.[q.question_key];
    return raw !== undefined && raw !== null && String(raw).trim() !== '';
  });

  if (answeredQuestions.length > 0) {
    drawSectionHeading(t.pdfResponsesHeading);
    for (const q of answeredQuestions) {
      const raw = registration.answers?.[q.question_key];
      const displayVal =
        typeof raw === 'boolean'
          ? raw
            ? t.pdfYes
            : t.pdfNo
          : getLocalizedQuestionOption(String(raw ?? '—'), lang);
      drawFieldRow(getLocalizedQuestionLabel(q.label, lang), displayVal);
    }
  }

  // Section 4: Event Guidelines & Rules
  if (event.rules && event.rules.length > 0) {
    drawSectionHeading(t.pdfRulesHeading);
    const localizedRules = getLocalizedEventRules(event.rules, lang);
    setCanvasFont(ctx, { weight: 'normal', sizePt: 9 });

    localizedRules.forEach((rule, idx) => {
      const lines = wrapTextLines(ctx, `${idx + 1}. ${rule}`, CONTENT_WIDTH_MM);
      const blockHeight = lines.length * 4.5 + 1.8;
      ensurePageSpace(blockHeight);
      setCanvasFont(ctx, { weight: 'normal', sizePt: 9 });
      ctx.fillStyle = '#334155';
      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, mmToPx(MARGIN_MM), mmToPx(y + lineIdx * 4.5));
      });
      y += blockHeight;
    });
  }

  // Highlighted Mandatory Entry Instruction Box (near bottom above footer)
  y += 6;
  setCanvasFont(ctx, { weight: '700', sizePt: 9.5 });
  const passNoteLines = wrapTextLines(ctx, t.mandatoryPassInstruction, CONTENT_WIDTH_MM - 12);
  const passBoxHeight = 11.5 + passNoteLines.length * 4.8;
  ensurePageSpace(passBoxHeight + 3);
  drawRoundedRect(ctx, MARGIN_MM, y, CONTENT_WIDTH_MM, passBoxHeight, 2.5, '#FFFBEB', '#F59E0B');
  drawRoundedRect(ctx, MARGIN_MM, y, 2.2, passBoxHeight, 1, '#D97706');

  setCanvasFont(ctx, { weight: '700', sizePt: 8.5 });
  ctx.fillStyle = '#B45309';
  ctx.fillText(t.pdfMandatoryPassHeading, mmToPx(MARGIN_MM + 6), mmToPx(y + 6.2));

  setCanvasFont(ctx, { weight: '700', sizePt: 9.6 });
  ctx.fillStyle = '#0F172A';
  passNoteLines.forEach((line, lineIdx) => {
    ctx.fillText(line, mmToPx(MARGIN_MM + 6), mmToPx(y + 11.8 + lineIdx * 4.8));
  });
  y += passBoxHeight;

  // Footer on every page
  const registeredTime = new Date(registration.created_at).toLocaleString(
    lang === 'hi' ? 'hi-IN' : 'en-IN',
    { timeZone: 'Asia/Kolkata' }
  );
  const footerText = `${t.pdfFooterPrefix} ${registeredTime} · ${t.pdfFooterInstruction}`;

  pages.forEach((canvas, idx) => {
    const pageCtx = canvas.getContext('2d');
    if (!pageCtx) return;
    const footerY = 283;
    pageCtx.strokeStyle = '#E2E8F0';
    pageCtx.lineWidth = mmToPx(0.3);
    pageCtx.beginPath();
    pageCtx.moveTo(mmToPx(MARGIN_MM), mmToPx(footerY - 5));
    pageCtx.lineTo(mmToPx(A4_WIDTH_MM - MARGIN_MM), mmToPx(footerY - 5));
    pageCtx.stroke();

    setCanvasFont(pageCtx, { weight: 'normal', sizePt: 8.2 });
    pageCtx.fillStyle = '#64748B';
    pageCtx.fillText(footerText, mmToPx(MARGIN_MM), mmToPx(footerY));

    if (pages.length > 1) {
      pageCtx.textAlign = 'right';
      pageCtx.fillText(
        `${idx + 1} / ${pages.length}`,
        mmToPx(A4_WIDTH_MM - MARGIN_MM),
        mmToPx(footerY)
      );
      pageCtx.textAlign = 'left';
    }
  });

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pages.forEach((canvas, index) => {
    if (index > 0) {
      doc.addPage();
    }
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    doc.addImage(imgData, 'JPEG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, undefined, 'FAST');
  });

  doc.save(`${registration.registration_code}_Registration_Pass.pdf`);
}
