import QRCode from 'qrcode';

export function normalizeDonationUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function drawQrCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number,
  instruction: string,
  moduleColor: string = '#064E3B',
  borderColor: string = '#DCE3CE'
): boolean {
  const normalized = normalizeDonationUrl(url);
  if (!normalized) return false;

  try {
    const qr = QRCode.create(normalized, { errorCorrectionLevel: 'M' });
    const moduleCount = qr.modules.size;
    const data = qr.modules.data;

    const labelH = 24;
    const totalH = boxSize + labelH;
    const pad = Math.max(8, Math.round(boxSize * 0.08));
    const qrDrawArea = boxSize - pad * 2;
    const cellSize = qrDrawArea / moduleCount;

    ctx.save();
    // White backing card for reliable scanning regardless of template background
    ctx.beginPath();
    const r = 12;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + boxSize - r, y);
    ctx.quadraticCurveTo(x + boxSize, y, x + boxSize, y + r);
    ctx.lineTo(x + boxSize, y + totalH - r);
    ctx.quadraticCurveTo(x + boxSize, y + totalH, x + boxSize - r, y + totalH);
    ctx.lineTo(x + r, y + totalH);
    ctx.quadraticCurveTo(x, y + totalH, x, y + totalH - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Draw crisp QR modules
    ctx.fillStyle = moduleColor;
    const startX = x + pad;
    const startY = y + pad;
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (data[row * moduleCount + col]) {
          ctx.fillRect(
            startX + col * cellSize,
            startY + row * cellSize,
            Math.ceil(cellSize),
            Math.ceil(cellSize)
          );
        }
      }
    }

    // Clear instruction below QR
    const labelText = (instruction.trim() || 'SCAN TO SUPPORT').toUpperCase();
    ctx.fillStyle = moduleColor;
    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, x + boxSize / 2, y + boxSize + labelH / 2 - 2, boxSize - 10);
    ctx.restore();
    return true;
  } catch {
    return false;
  }
}
