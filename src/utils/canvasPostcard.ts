import {
  EXPORT_FORMATS,
  IVC_CONFIG,
  calculateFundraisingMetrics,
  formatLocalTimestamp,
  formatNaira,
} from '../config/ivcConfig';
import {
  ExportFormatId,
  FundraisingDraft,
  FundraisingMetrics,
  TypographyPreset,
} from '../types/fundraising';
import { CountdownSnapshot } from './countdown';
import { drawQrCardOnCanvas, normalizeDonationUrl } from './qrCanvas';

export interface CardRenderInput {
  draft: FundraisingDraft;
  countdown: CountdownSnapshot;
  logoImage: HTMLImageElement | null;
  photoImage: HTMLImageElement | null;
  formatId: ExportFormatId;
}

interface FontPair {
  display: string;
  body: string;
  mono: string;
}

function getFontPair(preset: TypographyPreset): FontPair {
  switch (preset) {
    case 'editorial_serif':
      return {
        display: '"Playfair Display", Georgia, serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        mono: '"JetBrains Mono", monospace',
      };
    case 'geometric_bold':
      return {
        display: '"Bricolage Grotesque", "Outfit", sans-serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        mono: '"JetBrains Mono", monospace',
      };
    case 'modern_sans':
    default:
      return {
        display: '"Outfit", system-ui, sans-serif',
        body: '"Plus Jakarta Sans", system-ui, sans-serif',
        mono: '"JetBrains Mono", monospace',
      };
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 6, g: 78, b: 59 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58;
}

function getContrastText(bgHex: string): string {
  return isLightColor(bgHex) ? '#053B2C' : '#FFFFFF';
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  halfSize: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeRect(-halfSize, -halfSize, halfSize * 2, halfSize * 2);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-halfSize, -halfSize, halfSize * 2, halfSize * 2);
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        let sliced = word;
        while (ctx.measureText(`${sliced}…`).width > maxWidth && sliced.length > 1) {
          sliced = sliced.slice(0, -1);
        }
        lines.push(sliced + (sliced.length < word.length ? '…' : ''));
        currentLine = '';
      }

      if (lines.length === maxLines) {
        if (currentLine || i < words.length - 1) {
          let last = lines[maxLines - 1];
          while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = `${last.replace(/…$/, '')}…`;
        }
        return lines;
      }
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  return lines;
}

function drawHeaderLogo(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ringColor;
  ctx.stroke();

  const innerR = radius - 5;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const drawSize = innerR * 1.92;
    ctx.drawImage(
      logoImg,
      cx - drawSize / 2,
      cy - drawSize / 2,
      drawSize,
      drawSize
    );
  } else {
    ctx.fillStyle = '#064E3B';
    ctx.font = '800 18px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MSSN', cx, cy);
  }
  ctx.restore();
  ctx.restore();
}

function drawCamperPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  shape: FundraisingDraft['photoShape'],
  zoom: number,
  offsetX: number,
  offsetY: number,
  initials: string,
  ringColor: string
) {
  ctx.save();
  ctx.shadowColor = 'rgba(6, 78, 59, 0.14)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;

  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  } else {
    drawRoundedRectPath(ctx, x, y, size, size, 24);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  const inset = 7;
  const innerX = x + inset;
  const innerY = y + inset;
  const innerSize = size - inset * 2;

  ctx.save();
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, innerSize / 2, 0, Math.PI * 2);
  } else {
    drawRoundedRectPath(ctx, innerX, innerY, innerSize, innerSize, 18);
  }
  ctx.clip();

  ctx.fillStyle = '#E5ECD8';
  ctx.fillRect(innerX, innerY, innerSize, innerSize);

  if (img && img.complete && img.naturalWidth > 0) {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const baseScale = Math.max(innerSize / natW, innerSize / natH);
    const scale = baseScale * Math.max(1, zoom);
    const drawW = natW * scale;
    const drawH = natH * scale;

    const maxShiftX = Math.max((drawW - innerSize) / 2, innerSize * 0.15);
    const maxShiftY = Math.max((drawH - innerSize) / 2, innerSize * 0.15);
    const shiftX = (offsetX / 100) * maxShiftX;
    const shiftY = (offsetY / 100) * maxShiftY;

    const drawX = innerX + (innerSize - drawW) / 2 + shiftX;
    const drawY = innerY + (innerSize - drawH) / 2 + shiftY;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    const grad = ctx.createLinearGradient(innerX, innerY, innerX + innerSize, innerY + innerSize);
    grad.addColorStop(0, '#064E3B');
    grad.addColorStop(1, '#04392B');
    ctx.fillStyle = grad;
    ctx.fillRect(innerX, innerY, innerSize, innerSize);

    ctx.fillStyle = '#D9F99D';
    ctx.font = `700 ${Math.round(innerSize * 0.34)}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, innerX + innerSize / 2, innerY + innerSize / 2 + 2);
  }
  ctx.restore();

  ctx.save();
  if (shape === 'circle') {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 - 2, 0, Math.PI * 2);
  } else {
    drawRoundedRectPath(ctx, x + 2, y + 2, size - 4, size - 4, 24);
  }
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = ringColor;
  ctx.stroke();
  ctx.restore();
}

function drawSmallCheckIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strokeColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(163, 206, 0, 0.2)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + 0.5);
  ctx.lineTo(cx - r * 0.08, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.32);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawCalendarIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  drawRoundedRectPath(ctx, x, y + 2, 16, 14, 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.lineTo(x + 16, y + 7);
  ctx.moveTo(x + 4.5, y);
  ctx.lineTo(x + 4.5, y + 4);
  ctx.moveTo(x + 11.5, y);
  ctx.lineTo(x + 11.5, y + 4);
  ctx.stroke();
  ctx.restore();
}

function drawPinIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x + 8, y + 6.5, 5, Math.PI, 0, false);
  ctx.lineTo(x + 8, y + 16.5);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 8, y + 6.5, 1.7, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  bgStyle: FundraisingDraft['backgroundStyle'],
  templateId: FundraisingDraft['templateId'],
  accentColor: string
) {
  const isDarkBg = bgStyle === 'deep_emerald';
  let baseFill = '#FFFFFF';
  if (bgStyle === 'warm_cream') baseFill = '#F8FAF2';
  else if (bgStyle === 'geometric_pattern') baseFill = '#FAF8F0';
  else if (bgStyle === 'deep_emerald') baseFill = '#053B2C';

  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, W, H);

  if (bgStyle === 'geometric_pattern' || templateId === 'islamic_classic') {
    ctx.save();
    ctx.strokeStyle = isDarkBg
      ? 'rgba(255, 255, 255, 0.045)'
      : 'rgba(6, 78, 59, 0.045)';
    ctx.lineWidth = 1.2;
    const step = 135;
    for (let y = 160; y <= H - 120; y += step) {
      for (let x = 70; x <= W - 70; x += step) {
        drawEightPointStar(ctx, x, y, 22);
      }
    }
    ctx.restore();
  } else if (templateId === 'premium_green' && !isDarkBg) {
    ctx.save();
    ctx.strokeStyle = 'rgba(137, 176, 0, 0.08)';
    ctx.lineWidth = 1.4;
    for (let baseY = 200; baseY <= H - 140; baseY += 62) {
      ctx.beginPath();
      for (let x = 32; x <= W - 32; x += 24) {
        const waveY = baseY + Math.sin(x * 0.014 + baseY * 0.02) * 10;
        if (x === 32) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Template perimeter framing
  if (templateId === 'islamic_classic') {
    ctx.save();
    ctx.strokeStyle = isDarkBg ? '#D9F99D' : '#064E3B';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, 20, 20, W - 40, H - 40, 22);
    ctx.stroke();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, 29, 29, W - 58, H - 58, 16);
    ctx.stroke();

    // Corner rosettes
    [
      [42, 42],
      [W - 42, 42],
      [42, H - 42],
      [W - 42, H - 42],
    ].forEach(([rx, ry]) => {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.4;
      drawEightPointStar(ctx, rx, ry, 8);
    });
    ctx.restore();
  } else if (templateId === 'premium_green') {
    ctx.save();
    ctx.strokeStyle = isDarkBg ? '#A3CE00' : '#064E3B';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, 22, 22, W - 44, H - 44, 22);
    ctx.stroke();
    ctx.restore();
  } else if (templateId === 'minimal_campaign') {
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, W, 10);
    ctx.restore();
  }
}

function getQrBoxDimension(preset: FundraisingDraft['qrSize']): number {
  switch (preset) {
    case 'compact':
      return 104;
    case 'large':
      return 144;
    case 'standard':
    default:
      return 124;
  }
}

function renderMilestonesStrip(
  ctx: CanvasRenderingContext2D,
  metrics: FundraisingMetrics,
  fonts: FontPair,
  x: number,
  y: number,
  w: number,
  accentColor: string,
  darkSurface: boolean
): number {
  const h = 58;
  const gap = 12;
  const itemW = (w - gap * 3) / 4;

  ctx.save();
  metrics.milestones.forEach((m, idx) => {
    const mx = x + idx * (itemW + gap);
    drawRoundedRectPath(ctx, mx, y, itemW, h, 10);

    if (m.reached) {
      ctx.fillStyle = accentColor;
      ctx.fill();
    } else {
      ctx.fillStyle = darkSurface
        ? 'rgba(255, 255, 255, 0.08)'
        : '#F1F5F9';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = darkSurface ? 'rgba(255,255,255,0.16)' : '#CBD5E1';
      ctx.stroke();
    }

    const textColor = m.reached
      ? getContrastText(accentColor)
      : darkSurface
      ? '#E2E8F0'
      : '#334155';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = textColor;
    ctx.font = `700 15px ${fonts.mono}`;
    ctx.fillText(formatNaira(m.amount), mx + itemW / 2, y + 10, itemW - 12);

    ctx.font = `700 11px ${fonts.display}`;
    ctx.fillText(
      m.reached ? `${m.percent}% · REACHED` : `${m.percent}%`,
      mx + itemW / 2,
      y + 33,
      itemW - 12
    );
  });
  ctx.restore();

  return h;
}

export function renderFundraisingCardToCanvas(
  canvas: HTMLCanvasElement,
  input: CardRenderInput
): void {
  const formatSpec = EXPORT_FORMATS[input.formatId] ?? EXPORT_FORMATS.instagram_square;
  canvas.width = formatSpec.width;
  canvas.height = formatSpec.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { draft, countdown, logoImage, photoImage } = input;
  const fonts = getFontPair(draft.typographyPreset);
  const metrics = calculateFundraisingMetrics(
    draft.targetAmount,
    draft.amountRaised,
    draft.allowOverTarget
  );

  // Logical coordinate space: fixed width 1080, scaled cleanly to export width (1080 or 2480 for A4)
  const scaleFactor = formatSpec.width / 1080;
  const W = 1080;
  const H = formatSpec.height / scaleFactor;

  ctx.save();
  ctx.scale(scaleFactor, scaleFactor);

  const isDarkCanvas = draft.backgroundStyle === 'deep_emerald';
  const accent = draft.accentColor || '#A3CE00';
  const template = draft.templateId;

  // Resolved semantic ink colors on base canvas
  const inkPrimary = isDarkCanvas ? '#FFFFFF' : '#1E293B';
  const inkSecondary = isDarkCanvas ? '#D1FAE5' : '#475569';
  const inkMuted = isDarkCanvas ? '#94A3B8' : '#64748B';
  const forestBrand = isDarkCanvas ? '#D9F99D' : '#064E3B';
  const borderSubtle = isDarkCanvas ? 'rgba(255,255,255,0.16)' : '#DCE3CE';
  const cardSurface = isDarkCanvas
    ? 'rgba(255, 255, 255, 0.08)'
    : template === 'modern_professional'
    ? '#FFFFFF'
    : '#EFF5E0';

  const campEditionText = draft.lockOfficialCampDetails
    ? IVC_CONFIG.fixedEditionEnglish
    : `${draft.campEdition.trim() || '117th IVC'} · ${draft.campName.trim() || 'Islamic Vacation Course'}`;
  const dateEngText = draft.lockOfficialCampDetails
    ? `${IVC_CONFIG.fixedHijriDate} · ${IVC_CONFIG.fixedDateEnglish}`
    : draft.campDatesCustom.trim() || `${IVC_CONFIG.fixedHijriDate} · ${IVC_CONFIG.fixedDateEnglish}`;
  const venueEngText = draft.lockOfficialCampDetails
    ? IVC_CONFIG.fixedVenueEnglish
    : draft.campLocationCustom.trim() || IVC_CONFIG.fixedVenueEnglish;
  const portalDisplay = (draft.portalUrl.trim() || IVC_CONFIG.registrationUrl).replace(/^https?:\/\//i, '');

  const normalizedDonation = normalizeDonationUrl(draft.donationUrl);
  const canDrawQr = Boolean(draft.showQrCode && normalizedDonation);
  const qrSize = getQrBoxDimension(draft.qrSize);
  const qrTotalH = qrSize + 24;

  // 1. Background & Template Perimeter
  drawBackgroundLayer(ctx, W, H, draft.backgroundStyle, template, accent);

  const padX = template === 'minimal_campaign' ? 68 : 64;
  const contentW = W - padX * 2;
  let y = 32;

  // =========================================================================
  // 2. HEADER (Template-specific architecture)
  // =========================================================================
  if (template === 'premium_green') {
    const headerX = 32;
    const headerW = W - 64;
    const headerH = 148;

    ctx.save();
    drawRoundedRectPath(ctx, headerX, y, headerW, headerH, 16);
    ctx.fillStyle = '#064E3B';
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1.5;
    for (let gx = 80; gx <= W; gx += 130) {
      drawEightPointStar(ctx, gx, y + headerH / 2, 32);
    }
    ctx.restore();

    ctx.fillStyle = accent;
    ctx.fillRect(headerX, y + headerH, headerW, 5);

    drawHeaderLogo(ctx, logoImage, 108, y + headerH / 2, 42, accent);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#C4EC5B';
    ctx.font = `700 12.5px ${fonts.body}`;
    ctx.fillText(
      `${IVC_CONFIG.organizationFull} · ${IVC_CONFIG.areaUnit}`,
      168,
      y + 24
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 25px ${fonts.display}`;
    ctx.fillText(campEditionText, 168, y + 48, 550);

    ctx.save();
    ctx.direction = 'rtl';
    ctx.fillStyle = '#D9F99D';
    ctx.font = '700 19px "Noto Naskh Arabic", serif';
    ctx.fillText(
      `${IVC_CONFIG.fixedEditionArabic} · ${IVC_CONFIG.fixedThemeArabic} (${IVC_CONFIG.fixedThemeEnglish})`,
      168,
      y + 86,
      550
    );
    ctx.restore();
    ctx.restore();

    // Badge
    const badgeW = 248;
    const badgeH = 48;
    const badgeX = W - 56 - badgeW;
    const badgeY = y + (headerH - badgeH) / 2;
    drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 11);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = getContrastText(accent);
    ctx.font = `800 14.5px ${fonts.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CAMP FEE SOURCE CARD', badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

    y += headerH + 22;
  } else if (template === 'islamic_classic') {
    const headerTop = y + 18;
    drawHeaderLogo(ctx, logoImage, W / 2, headerTop + 34, 38, accent);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = accent;
    ctx.font = `700 13px ${fonts.body}`;
    ctx.fillText(
      `${IVC_CONFIG.organizationFull} · ${IVC_CONFIG.areaUnit}`,
      W / 2,
      headerTop + 82
    );

    ctx.fillStyle = forestBrand;
    ctx.font = `700 28px ${fonts.display}`;
    ctx.fillText(campEditionText, W / 2, headerTop + 104, contentW);

    ctx.fillStyle = inkSecondary;
    ctx.font = '700 19px "Noto Naskh Arabic", serif';
    ctx.fillText(
      `${IVC_CONFIG.fixedThemeArabic} · ${IVC_CONFIG.fixedThemeEnglish} · CAMP FEE SOURCE CARD`,
      W / 2,
      headerTop + 140,
      contentW
    );

    // Classic ornamental rule
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, headerTop + 166);
    ctx.lineTo(W - padX, headerTop + 166);
    ctx.stroke();
    ctx.restore();

    y = headerTop + 178;
  } else if (template === 'modern_professional') {
    const headerH = 122;
    drawRoundedRectPath(ctx, padX, y + 8, contentW, headerH, 16);
    ctx.fillStyle = isDarkCanvas ? 'rgba(255,255,255,0.08)' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = borderSubtle;
    ctx.stroke();

    drawHeaderLogo(ctx, logoImage, padX + 54, y + 8 + headerH / 2, 34, accent);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = accent;
    ctx.font = `700 12px ${fonts.body}`;
    ctx.fillText('CAMP FEE SOURCE CARD · MSSN LAGOS', padX + 106, y + 28);

    ctx.fillStyle = inkPrimary;
    ctx.font = `700 24px ${fonts.display}`;
    ctx.fillText(campEditionText, padX + 106, y + 48, 520);

    ctx.fillStyle = inkMuted;
    ctx.font = `500 14px ${fonts.body}`;
    ctx.fillText(
      `${IVC_CONFIG.fixedThemeEnglish} · ${IVC_CONFIG.fixedThemeArabic}`,
      padX + 106,
      y + 82,
      520
    );

    // Right status pill
    const pillW = 216;
    const pillH = 44;
    const pillX = padX + contentW - 22 - pillW;
    const pillY = y + 8 + (headerH - pillH) / 2;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 10);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = getContrastText(accent);
    ctx.font = `700 13.5px ${fonts.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      metrics.isCompleted ? 'GOAL COMPLETED' : 'ACTIVE CAMPAIGN',
      pillX + pillW / 2,
      pillY + pillH / 2 + 1
    );
    ctx.restore();

    y += headerH + 26;
  } else {
    // Minimal Campaign
    drawHeaderLogo(ctx, logoImage, padX + 28, y + 38, 28, accent);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = inkMuted;
    ctx.font = `600 12px ${fonts.body}`;
    ctx.fillText('CAMP FEE SOURCE CARD', padX + 70, y + 18);

    ctx.fillStyle = inkPrimary;
    ctx.font = `700 24px ${fonts.display}`;
    ctx.fillText(campEditionText, padX + 70, y + 36, contentW - 240);

    ctx.textAlign = 'right';
    ctx.fillStyle = forestBrand;
    ctx.font = `700 16px "Noto Naskh Arabic", serif`;
    ctx.fillText(IVC_CONFIG.fixedThemeArabic, W - padX, y + 26);
    ctx.font = `600 13px ${fonts.body}`;
    ctx.fillStyle = inkMuted;
    ctx.fillText(IVC_CONFIG.fixedThemeEnglish, W - padX, y + 52);

    ctx.strokeStyle = borderSubtle;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, y + 84);
    ctx.lineTo(W - padX, y + 84);
    ctx.stroke();
    ctx.restore();

    y += 102;
  }

  // =========================================================================
  // 3. LIVE COUNTDOWN STRIP (Always dynamic to Dec. 25th)
  // =========================================================================
  if (template === 'minimal_campaign') {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = forestBrand;
    ctx.font = `700 13px ${fonts.display}`;
    const cdText =
      countdown.status === 'upcoming'
        ? `I WILL BE AT IVC  ·  ${countdown.daysStr}D : ${countdown.hoursStr}H : ${countdown.minutesStr}M : ${countdown.secondsStr}S TO DEC. 25`
        : 'I WILL BE AT IVC  ·  DEC. 25TH – JAN 1ST, 2027';
    ctx.fillText(cdText, padX, y + 12);
    ctx.restore();
    y += 34;
  } else {
    const ribbonH = 52;
    drawRoundedRectPath(ctx, padX, y, contentW, ribbonH, 12);
    ctx.fillStyle = template === 'premium_green' ? accent : '#064E3B';
    ctx.fill();

    const leftTextColor =
      template === 'premium_green' ? getContrastText(accent) : '#D9F99D';
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = leftTextColor;
    ctx.font = `800 15.5px ${fonts.display}`;

    if (countdown.status === 'upcoming') {
      ctx.fillText('I WILL BE AT IVC · DEC. 25TH COUNTDOWN', padX + 20, y + ribbonH / 2 + 1);

      const units = [
        { value: countdown.daysStr, label: 'D' },
        { value: countdown.hoursStr, label: 'H' },
        { value: countdown.minutesStr, label: 'M' },
        { value: countdown.secondsStr, label: 'S' },
      ];
      const boxW = 76;
      const boxH = 36;
      const boxGap = 8;
      let bx = padX + contentW - 16 - (units.length * boxW + (units.length - 1) * boxGap);
      const by = y + (ribbonH - boxH) / 2;

      units.forEach((u) => {
        drawRoundedRectPath(ctx, bx, by, boxW, boxH, 8);
        ctx.fillStyle = template === 'premium_green' ? '#064E3B' : accent;
        ctx.fill();

        const unitText = template === 'premium_green' ? '#FFFFFF' : getContrastText(accent);
        const labelText = template === 'premium_green' ? '#C4EC5B' : getContrastText(accent);
        ctx.fillStyle = unitText;
        ctx.font = `700 18px ${fonts.mono}`;
        ctx.textAlign = 'left';
        ctx.fillText(u.value, bx + 11, by + boxH / 2 + 1);

        ctx.fillStyle = labelText;
        ctx.font = `700 11.5px ${fonts.display}`;
        ctx.textAlign = 'right';
        ctx.fillText(u.label, bx + boxW - 10, by + boxH / 2 + 1);
        bx += boxW + boxGap;
      });
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(
        'I WILL BE AT IVC · 117TH ISLAMIC VACATION COURSE',
        W / 2,
        y + ribbonH / 2 + 1
      );
    }
    ctx.restore();
    y += ribbonH + 18;
  }

  // =========================================================================
  // 4. PROFILE + CAMPER IDENTITY + SUPPORTER MESSAGE
  // =========================================================================
  const isTall = H >= 1300;
  const photoSize = isTall ? 248 : 204;
  const photoX = padX;
  const photoY = y;

  const displayName = draft.fullName.trim() || 'Prospective IVC Camper';
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() ?? '')
      .join('') || 'MC';

  drawCamperPhoto(
    ctx,
    photoImage,
    photoX,
    photoY,
    photoSize,
    draft.photoShape,
    draft.photoZoom,
    draft.photoOffsetX,
    draft.photoOffsetY,
    initials,
    accent
  );

  // Tagline under photo
  if (draft.tagline.trim()) {
    ctx.save();
    ctx.fillStyle = inkSecondary;
    ctx.font = `italic 500 13.5px ${fonts.body}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const tagLines = wrapText(ctx, `“${draft.tagline.trim()}”`, photoSize + 10, 2);
    tagLines.forEach((line, idx) => {
      ctx.fillText(line, photoX + photoSize / 2, photoY + photoSize + 8 + idx * 18);
    });
    ctx.restore();
  }

  // Optional QR placement: profile_side
  const qrInProfileSide = canDrawQr && draft.qrPlacement === 'profile_side';
  const rightColX = photoX + photoSize + 28;
  const rightColW = qrInProfileSide
    ? W - padX - rightColX - qrSize - 18
    : W - padX - rightColX;

  if (qrInProfileSide) {
    drawQrCardOnCanvas(
      ctx,
      draft.donationUrl,
      W - padX - qrSize,
      photoY,
      qrSize,
      draft.qrInstruction,
      '#064E3B',
      borderSubtle
    );
  }

  let ry = photoY;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = isDarkCanvas ? '#C4EC5B' : '#557200';
  ctx.font = `700 12px ${fonts.display}`;
  ctx.fillText('FUNDRAISING CAMPAIGN FOR', rightColX, ry);
  ry += 18;

  let nameFontSize = isTall ? 36 : 33;
  ctx.font = `700 ${nameFontSize}px ${fonts.display}`;
  let nameLines = wrapText(ctx, displayName, rightColW, 2);
  if (nameLines.length === 2 && ctx.measureText(nameLines[0]).width > rightColW * 0.92) {
    nameFontSize = 28;
    ctx.font = `700 ${nameFontSize}px ${fonts.display}`;
    nameLines = wrapText(ctx, displayName, rightColW, 2);
  }
  ctx.fillStyle = inkPrimary;
  nameLines.forEach((line) => {
    ctx.fillText(line, rightColX, ry);
    ry += nameFontSize + 4;
  });
  ry += 6;

  // Area Council + Optional Institution & Course
  ctx.fillStyle = forestBrand;
  ctx.font = `700 16.5px ${fonts.body}`;
  const councilLine = wrapText(
    ctx,
    draft.areaCouncil.trim() || 'MSSN Lagos Area Council',
    rightColW,
    1
  )[0];
  if (councilLine) {
    ctx.fillText(councilLine, rightColX, ry);
    ry += 22;
  }

  const academicParts = [draft.institution.trim(), draft.courseOrDept.trim()].filter(Boolean);
  if (academicParts.length > 0) {
    ctx.fillStyle = inkSecondary;
    ctx.font = `500 14px ${fonts.body}`;
    const acadLines = wrapText(ctx, academicParts.join(' · '), rightColW, 2);
    acadLines.forEach((l) => {
      ctx.fillText(l, rightColX, ry);
      ry += 19;
    });
  }
  ry += 8;

  // Personal Message to Supporters
  const messageText = draft.personalMessage.trim();
  const minProfileBottom = photoY + photoSize + (draft.tagline.trim() ? 42 : 10);
  if (messageText) {
    const msgPad = 13;
    ctx.font = `500 ${isTall ? 15.5 : 14}px ${fonts.body}`;
    const maxMsgLines = isTall ? 5 : 3;
    const msgLines = wrapText(ctx, messageText, rightColW - msgPad * 2, maxMsgLines);
    const msgBoxH = Math.max(76, 32 + msgLines.length * (isTall ? 22 : 19));

    drawRoundedRectPath(ctx, rightColX, ry, rightColW, msgBoxH, 12);
    ctx.fillStyle = cardSurface;
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = borderSubtle;
    ctx.stroke();

    ctx.fillStyle = isDarkCanvas ? '#C4EC5B' : '#557200';
    ctx.font = `700 11px ${fonts.display}`;
    ctx.fillText('PERSONAL MESSAGE', rightColX + msgPad, ry + 10);

    ctx.fillStyle = inkPrimary;
    ctx.font = `500 ${isTall ? 15.5 : 14}px ${fonts.body}`;
    msgLines.forEach((line, idx) => {
      ctx.fillText(line, rightColX + msgPad, ry + 27 + idx * (isTall ? 22 : 19));
    });

    ry += msgBoxH + 8;
  }
  ctx.restore();

  y = Math.max(minProfileBottom, ry + 6);

  // =========================================================================
  // 5. FUNDRAISING PROGRESS PANEL (+ Optional QR in fee_panel + Milestones)
  // =========================================================================
  const qrInFooterRight = canDrawQr && draft.qrPlacement === 'footer_right';
  const footerH = 148;
  const footerY = H - footerH - (template === 'minimal_campaign' ? 0 : 28);
  const qrInFeePanel = canDrawQr && draft.qrPlacement === 'fee_panel';
  const feePanelX = padX;
  const feePanelW = contentW;
  const feePanelDark = template !== 'minimal_campaign';

  const transferItems = [
    draft.accountNumber.trim(),
    draft.bankName.trim(),
    draft.accountName.trim(),
  ].filter(Boolean);
  const hasTransferDetails = transferItems.length > 0;
  const paymentLine = draft.paymentInstructions.trim();
  const hasContactLine = Boolean(
    draft.whatsappNumber.trim() || paymentLine || draft.contactMethod
  );

  const feeInnerW = qrInFeePanel ? feePanelW - 48 - qrSize - 24 : feePanelW - 48;
  const feePanelH = Math.max(
    qrInFeePanel ? qrTotalH + 34 : 168,
    (draft.showMilestones ? 216 : 158) +
      (hasTransferDetails ? 32 : 0) +
      (hasContactLine ? 24 : 0)
  );

  ctx.save();
  if (feePanelDark) {
    drawRoundedRectPath(ctx, feePanelX, y, feePanelW, feePanelH, 18);
    ctx.fillStyle = template === 'modern_professional' ? '#0F172A' : '#064E3B';
    ctx.fill();

    ctx.save();
    drawRoundedRectPath(ctx, feePanelX, y, feePanelW, feePanelH, 18);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(feePanelX, y, feePanelW, 5);
    ctx.restore();
  } else {
    drawRoundedRectPath(ctx, feePanelX, y, feePanelW, feePanelH, 16);
    ctx.fillStyle = isDarkCanvas ? 'rgba(255,255,255,0.08)' : '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isDarkCanvas ? accent : '#064E3B';
    ctx.stroke();
  }

  const panelInk = feePanelDark ? '#FFFFFF' : inkPrimary;
  const panelLabel = feePanelDark ? '#C4EC5B' : forestBrand;
  const panelSub = feePanelDark ? '#D1FAE5' : inkSecondary;

  const fx = feePanelX + 24;
  const fy = y + 22;
  const colW = feeInnerW / 3;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Target
  ctx.fillStyle = panelLabel;
  ctx.font = `700 12px ${fonts.display}`;
  ctx.fillText('FUNDRAISING TARGET', fx, fy);
  ctx.fillStyle = panelInk;
  ctx.font = `700 32px ${fonts.mono}`;
  ctx.fillText(formatNaira(metrics.target), fx, fy + 18, colW - 10);

  // Raised
  ctx.fillStyle = panelLabel;
  ctx.font = `700 12px ${fonts.display}`;
  ctx.fillText(`RAISED (${metrics.percentageFormatted})`, fx + colW, fy);
  ctx.fillStyle = feePanelDark ? '#D9F99D' : '#059669';
  ctx.font = `700 32px ${fonts.mono}`;
  ctx.fillText(formatNaira(metrics.raised), fx + colW, fy + 18, colW - 10);

  // Outstanding Callout Box
  const remBoxX = fx + colW * 2;
  const remBoxW = colW - 4;
  const remBoxH = 62;
  drawRoundedRectPath(ctx, remBoxX, fy - 4, remBoxW, remBoxH, 12);
  ctx.fillStyle = accent;
  ctx.fill();

  const remTextColor = getContrastText(accent);
  ctx.fillStyle = remTextColor;
  ctx.font = `800 11px ${fonts.display}`;
  ctx.fillText(
    metrics.isCompleted ? 'CAMPAIGN STATUS' : 'OUTSTANDING BALANCE',
    remBoxX + 14,
    fy + 4,
    remBoxW - 24
  );
  ctx.font = `800 ${metrics.isCompleted ? 22 : 28}px ${fonts.mono}`;
  ctx.fillText(
    metrics.isCompleted ? 'TARGET REACHED' : formatNaira(metrics.outstanding),
    remBoxX + 14,
    fy + 22,
    remBoxW - 24
  );

  // Progress Bar
  const barY = fy + 74;
  const barH = 13;
  drawRoundedRectPath(ctx, fx, barY, feeInnerW, barH, 6.5);
  ctx.fillStyle = feePanelDark ? 'rgba(255,255,255,0.16)' : '#E2E8F0';
  ctx.fill();

  const barRatio = Math.min(1, metrics.percentage / 100);
  if (barRatio > 0) {
    drawRoundedRectPath(ctx, fx, barY, Math.max(14, feeInnerW * barRatio), barH, 6.5);
    ctx.fillStyle = feePanelDark ? accent : '#064E3B';
    ctx.fill();
  }

  ctx.fillStyle = panelSub;
  ctx.font = `600 13px ${fonts.body}`;
  ctx.fillText(
    metrics.isCompleted
      ? `Alhamdulillah! ${formatNaira(metrics.raised)} raised (${metrics.percentageFormatted} of target).`
      : `${metrics.percentageFormatted} funded · Every contribution helps reach ${formatNaira(metrics.target)}.`,
    fx,
    barY + 20,
    feeInnerW
  );

  let innerCursorY = barY + 46;

  // Optional Milestones inside Fee Panel
  if (draft.showMilestones) {
    const mH = renderMilestonesStrip(
      ctx,
      metrics,
      fonts,
      fx,
      innerCursorY,
      feeInnerW,
      accent,
      feePanelDark
    );
    innerCursorY += mH + 10;
  }

  // Dedicated Transfer Details Strip (Bank, Account Number, Account Name)
  if (hasTransferDetails) {
    const tBoxH = 26;
    drawRoundedRectPath(ctx, fx, innerCursorY, feeInnerW, tBoxH, 7);
    ctx.fillStyle = feePanelDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0';
    ctx.fill();

    ctx.fillStyle = feePanelDark ? '#FFFFFF' : '#064E3B';
    ctx.font = `700 12.5px ${fonts.mono}`;
    ctx.fillText(
      `TRANSFER TO: ${transferItems.join('  ·  ')}`,
      fx + 10,
      innerCursorY + 6,
      feeInnerW - 20
    );
    innerCursorY += tBoxH + 6;
  }

  // Support Contact & Payment Instructions Line
  if (hasContactLine) {
    const contactSummary = [
      draft.whatsappNumber.trim() ? `${draft.contactMethod}: ${draft.whatsappNumber.trim()}` : draft.contactMethod,
      paymentLine,
    ]
      .filter(Boolean)
      .join(' · ');
    ctx.fillStyle = panelLabel;
    ctx.font = `600 12.5px ${fonts.body}`;
    ctx.fillText(contactSummary, fx, innerCursorY, feeInnerW);
  }

  // Draw QR inside Fee Panel if configured
  if (qrInFeePanel) {
    drawQrCardOnCanvas(
      ctx,
      draft.donationUrl,
      feePanelX + feePanelW - 24 - qrSize,
      y + Math.max(20, (feePanelH - qrTotalH) / 2),
      qrSize,
      draft.qrInstruction,
      '#064E3B',
      borderSubtle
    );
  }
  ctx.restore();

  y += feePanelH + 14;

  // =========================================================================
  // 6. EXTRA DETAILS ON TALLER FORMATS (9:16 Status, 4:5 Portrait, A4 Print)
  //    or Fee Covers Strip + Optional Footer QR
  // =========================================================================
  const availableMidH = footerY - y - 10;

  // Render Fee Covers + Optional QR Strip in middle space
  if (availableMidH >= 36) {
    const effectiveFooterQrSize = Math.min(qrSize, Math.max(82, availableMidH - 30));
    const stripW = qrInFooterRight ? contentW - effectiveFooterQrSize - 24 : contentW;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = forestBrand;
    ctx.font = `700 12px ${fonts.display}`;
    ctx.fillText('CAMP FEE COVERS:', padX, y + 6);

    let cx = padX + 138;
    IVC_CONFIG.feeIncludes.forEach((item) => {
      if (cx + 120 <= padX + stripW) {
        drawSmallCheckIcon(ctx, cx + 8, y + 12, 8.5, isDarkCanvas ? '#C4EC5B' : '#064E3B');
        ctx.fillStyle = inkPrimary;
        ctx.font = `600 14px ${fonts.body}`;
        ctx.fillText(item, cx + 23, y + 4);
        cx += 23 + ctx.measureText(item).width + 26;
      }
    });

    // If tall format (9:16 Status / A4 Print), show expanded Camp Highlights & Support Call-to-Action box
    if (availableMidH >= 190) {
      const boxY = y + 38;
      const boxH = Math.min(availableMidH - 54, isTall ? 240 : 180);
      drawRoundedRectPath(ctx, padX, boxY, stripW, boxH, 16);
      ctx.fillStyle = cardSurface;
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = borderSubtle;
      ctx.stroke();

      ctx.fillStyle = forestBrand;
      ctx.font = `700 13px ${fonts.display}`;
      ctx.fillText('HOW TO SUPPORT THIS CAMPAIGN', padX + 22, boxY + 18);

      const steps = [
        `1. Contribute any amount toward the remaining ${formatNaira(metrics.outstanding)} camp fee.`,
        hasTransferDetails
          ? `2. Transfer to: ${transferItems.join(' · ')}${draft.paymentInstructions.trim() ? ` (${draft.paymentInstructions.trim()})` : ''}`
          : draft.paymentInstructions.trim()
          ? `2. Payment note: ${draft.paymentInstructions.trim()}`
          : `2. Use the portal link (${portalDisplay}) or scan the QR code.`,
        `3. Contact via ${draft.contactMethod}${draft.whatsappNumber.trim() ? ` (${draft.whatsappNumber.trim()})` : ''} to confirm support.`,
      ];

      ctx.fillStyle = inkPrimary;
      ctx.font = `500 15.5px ${fonts.body}`;
      let sy = boxY + 48;
      steps.forEach((s) => {
        const lines = wrapText(ctx, s, stripW - 44, 2);
        lines.forEach((l) => {
          ctx.fillText(l, padX + 22, sy);
          sy += 23;
        });
        sy += 8;
      });
    }

    if (qrInFooterRight) {
      const footerQrTotalH = effectiveFooterQrSize + 24;
      drawQrCardOnCanvas(
        ctx,
        draft.donationUrl,
        padX + contentW - effectiveFooterQrSize,
        Math.max(y, footerY - footerQrTotalH - 8),
        effectiveFooterQrSize,
        draft.qrInstruction,
        '#064E3B',
        borderSubtle
      );
    }
    ctx.restore();
  }

  // =========================================================================
  // 7. FOOTER BAND (English & Arabic Date & Location + Timestamp + Caveat)
  // =========================================================================
  const fX = template === 'minimal_campaign' ? 0 : 32;
  const fW = template === 'minimal_campaign' ? W : W - 64;
  const fY = footerY;

  ctx.save();
  if (template === 'minimal_campaign') {
    ctx.fillStyle = isDarkCanvas ? 'rgba(0,0,0,0.28)' : '#F1F5F9';
    ctx.fillRect(fX, fY, fW, footerH);
    ctx.fillStyle = accent;
    ctx.fillRect(fX, fY, fW, 3);
  } else {
    ctx.save();
    drawRoundedRectPath(ctx, fX, fY, fW, footerH, 16);
    ctx.fillStyle = '#232721';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.fillRect(fX, fY, fW, 4);
    ctx.restore();
  }

  const footerDarkBg = template !== 'minimal_campaign' || isDarkCanvas;
  const fInk = footerDarkBg ? '#FFFFFF' : '#1E293B';
  const fAccent = footerDarkBg ? '#D9F99D' : '#064E3B';
  const fMuted = footerDarkBg ? '#94A3B8' : '#64748B';
  const fIconColor = footerDarkBg ? '#A3CE00' : '#064E3B';

  ctx.textBaseline = 'top';
  const leftAnchorX = 64;

  // Date (English + Arabic)
  const dY = fY + 14;
  drawCalendarIcon(ctx, leftAnchorX, dY + 1, fIconColor);
  ctx.textAlign = 'left';
  ctx.fillStyle = fInk;
  ctx.font = `600 13.5px ${fonts.body}`;
  ctx.fillText(dateEngText, leftAnchorX + 26, dY, 550);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.fillStyle = fAccent;
  ctx.font = '600 14.5px "Noto Naskh Arabic", sans-serif';
  ctx.fillText(IVC_CONFIG.fixedDateArabic, leftAnchorX + 26, dY + 18, 550);
  ctx.restore();

  // Venue (English + Arabic)
  const vY = fY + 58;
  drawPinIcon(ctx, leftAnchorX, vY + 1, fIconColor);
  ctx.textAlign = 'left';
  ctx.fillStyle = fInk;
  ctx.font = `600 13.5px ${fonts.body}`;
  ctx.fillText(venueEngText, leftAnchorX + 26, vY, 550);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'left';
  ctx.fillStyle = fAccent;
  ctx.font = '600 14.5px "Noto Naskh Arabic", sans-serif';
  ctx.fillText(IVC_CONFIG.fixedVenueArabic, leftAnchorX + 26, vY + 18, 550);
  ctx.restore();

  // Right Side: Portal URL + Portal Brand + Optional Last Updated
  ctx.textAlign = 'right';
  ctx.fillStyle = fAccent;
  ctx.font = `700 14.5px ${fonts.display}`;
  ctx.fillText(`Official Portal: ${portalDisplay}`, W - 64, fY + 16, 360);

  ctx.fillStyle = fInk;
  ctx.font = `500 12.5px ${fonts.body}`;
  ctx.fillText(`Generated via ${IVC_CONFIG.portalName}`, W - 64, fY + 38, 360);

  if (draft.showLastUpdated) {
    ctx.fillStyle = fMuted;
    ctx.font = `500 11.5px ${fonts.body}`;
    ctx.fillText(
      `Last updated by user: ${formatLocalTimestamp(draft.lastUpdatedAt)}`,
      W - 64,
      fY + 62,
      360
    );
  }

  // Very Bottom Caveat (Small, centered)
  const caveatLineY = fY + 106;
  ctx.strokeStyle = footerDarkBg ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, caveatLineY);
  ctx.lineTo(W - 64, caveatLineY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = fMuted;
  ctx.font = `500 11.5px ${fonts.body}`;
  ctx.fillText(IVC_CONFIG.bottomCaveat, W / 2, caveatLineY + 11, W - 110);
  ctx.restore();

  ctx.restore(); // End logical scale
}

export function sanitizeFilenameSegment(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
  return cleaned || 'Camper';
}
