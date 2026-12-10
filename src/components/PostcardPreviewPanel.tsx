import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Share2,
  CheckCircle2,
  Info,
  ExternalLink,
  Copy,
  Printer,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import {
  EXPORT_FORMATS,
  IVC_CONFIG,
  buildWhatsappShareMessage,
  formatNaira,
} from '../config/ivcConfig';
import {
  ExportFormatId,
  FundraisingDraft,
  FundraisingMetrics,
} from '../types/fundraising';
import {
  renderFundraisingCardToCanvas,
  sanitizeFilenameSegment,
} from '../utils/canvasPostcard';
import { CountdownSnapshot } from '../utils/countdown';
import { normalizeDonationUrl } from '../utils/qrCanvas';

const FORMAT_LIST: ExportFormatId[] = [
  'instagram_square',
  'whatsapp_status',
  'portrait_4_5',
  'a4_print',
];

interface PostcardPreviewPanelProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  draft: FundraisingDraft;
  metrics: FundraisingMetrics;
  countdown: CountdownSnapshot;
  logoImage: HTMLImageElement | null;
  photoImage: HTMLImageElement | null;
  previewFormatId: ExportFormatId;
  onPreviewFormatChange: (formatId: ExportFormatId) => void;
}

export const PostcardPreviewPanel: React.FC<PostcardPreviewPanelProps> = ({
  canvasRef,
  draft,
  metrics,
  countdown,
  logoImage,
  photoImage,
  previewFormatId,
  onPreviewFormatChange,
}) => {
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'info';
    message: string;
  } | null>(null);
  const [exportingFormat, setExportingFormat] = useState<ExportFormatId | 'share' | null>(null);
  const [customShareMessage, setCustomShareMessage] = useState<string | null>(null);

  const defaultWhatsappMessage = useMemo(
    () => buildWhatsappShareMessage(draft, metrics),
    [draft, metrics]
  );

  const shareMessage = customShareMessage ?? defaultWhatsappMessage;

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const activeSpec = EXPORT_FORMATS[previewFormatId];
  const safeName = sanitizeFilenameSegment(draft.fullName);

  const renderFormatCanvas = (formatId: ExportFormatId): HTMLCanvasElement => {
    const spec = EXPORT_FORMATS[formatId];
    const offscreen = document.createElement('canvas');
    offscreen.width = spec.width;
    offscreen.height = spec.height;
    renderFundraisingCardToCanvas(offscreen, {
      draft,
      countdown,
      logoImage,
      photoImage,
      formatId,
    });
    return offscreen;
  };

  const triggerCanvasDownload = (canvas: HTMLCanvasElement, filename: string) => {
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportFormat = (formatId: ExportFormatId) => {
    setExportingFormat(formatId);
    try {
      const spec = EXPORT_FORMATS[formatId];
      const exportCanvas =
        formatId === previewFormatId && canvasRef.current
          ? canvasRef.current
          : renderFormatCanvas(formatId);
      const filename = `IVC-Fee-Source-Card-${safeName}-${spec.width}x${spec.height}.png`;
      triggerCanvasDownload(exportCanvas, filename);
      setFeedback({
        type: 'success',
        message: `Downloaded ${spec.label} (${spec.dimensionsLabel})`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handlePrintA4 = () => {
    const a4Canvas = renderFormatCanvas('a4_print');
    const dataUrl = a4Canvas.toDataURL('image/png', 1.0);
    const printWin = window.open('', '_blank', 'noopener,noreferrer');
    if (!printWin) {
      triggerCanvasDownload(a4Canvas, `IVC-Fee-Source-Card-${safeName}-A4.png`);
      setFeedback({
        type: 'info',
        message: 'Pop-up blocked; saved A4 PNG file so you can print directly.',
      });
      return;
    }
    printWin.document.write(`<!doctype html>
<html>
  <head>
    <title>Print IVC Camp Fee Source Card (A4)</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #fff; }
      img { width: 100%; max-width: 210mm; height: auto; display: block; }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" alt="IVC Camp Fee Source Card A4" />
    <script>window.onload = function() { setTimeout(function() { window.print(); }, 250); };</script>
  </body>
</html>`);
    printWin.document.close();
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setFeedback({
        type: 'success',
        message: 'Fundraising message copied to clipboard.',
      });
    } catch {
      setFeedback({
        type: 'info',
        message: 'Select and copy the message text directly below.',
      });
    }
  };

  const handleOpenWhatsapp = () => {
    const cleanPhone = draft.whatsappNumber.replace(/[^\d]/g, '');
    const waUrl =
      cleanPhone.length >= 10
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(shareMessage)}`
        : `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setFeedback({
      type: 'info',
      message: 'Opened WhatsApp with your personalized fundraising message.',
    });
  };

  const handleShareCardImage = async () => {
    const activeCanvas = canvasRef.current ?? renderFormatCanvas(previewFormatId);
    setExportingFormat('share');
    const filename = `IVC-Fee-Source-Card-${safeName}-${activeSpec.width}x${activeSpec.height}.png`;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        activeCanvas.toBlob((b) => resolve(b), 'image/png', 1.0)
      );

      if (blob && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([blob], filename, { type: 'image/png' });
        const canShareFiles =
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] });

        if (canShareFiles) {
          await navigator.share({
            title: `${draft.campEdition || '117th IVC'} — Camp Fee Source Card`,
            text: shareMessage,
            files: [file],
          });
          setFeedback({
            type: 'success',
            message: 'Shared your Camp Fee Source Card image.',
          });
          return;
        }
      }

      triggerCanvasDownload(activeCanvas, filename);
      setFeedback({
        type: 'info',
        message:
          'Direct file sharing is unavailable in this browser. Card PNG downloaded—attach it alongside your copied WhatsApp message.',
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        triggerCanvasDownload(activeCanvas, filename);
        setFeedback({
          type: 'info',
          message: 'Saved PNG image so you can attach it directly in WhatsApp.',
        });
      }
    } finally {
      setExportingFormat(null);
    }
  };

  const activePortalHref =
    normalizeDonationUrl(draft.portalUrl) ?? IVC_CONFIG.registrationUrl;

  return (
    <div className="bg-white border border-[#DCE3CE] rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
      {/* Live Card Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold font-display text-[#232721]">
            Live Card Preview
          </h2>
          <p className="text-xs text-slate-500">
            {activeSpec.label} · {activeSpec.dimensionsLabel}
          </p>
        </div>

        <div className="flex items-center gap-4 text-right">
          <div>
            <span className="block text-[11px] font-medium text-slate-500">
              Target
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-700">
              {formatNaira(metrics.target)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-slate-500">
              Remaining
            </span>
            <span className="font-mono tabular-nums text-lg font-bold text-[#064E3B]">
              {metrics.isCompleted ? 'Completed' : formatNaira(metrics.outstanding)}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Format Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Preview format"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
        >
          {FORMAT_LIST.map((fmtId) => {
            const spec = EXPORT_FORMATS[fmtId];
            const isActive = previewFormatId === fmtId;
            return (
              <button
                key={fmtId}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onPreviewFormatChange(fmtId)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#064E3B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spec.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Bounded Canvas Stage (fits Square, 9:16, 4:5, and A4 cleanly) */}
      <div className="w-full rounded-xl border border-[#DCE3CE] bg-[#F8FAF2] p-3 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={activeSpec.width}
          height={activeSpec.height}
          aria-label="Live IVC Camp Fee Source Card Preview"
          className="max-w-full max-h-[560px] w-auto h-auto rounded-lg shadow-xs block"
          style={{
            aspectRatio: `${activeSpec.width} / ${activeSpec.height}`,
          }}
        />
      </div>

      {/* Multi-Format High-Resolution Export Buttons */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#232721]">
            Download High-Resolution Formats
          </h3>
          <button
            type="button"
            onClick={handlePrintA4}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:text-[#557200] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print A4 Sheet
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FORMAT_LIST.map((fmtId) => {
            const spec = EXPORT_FORMATS[fmtId];
            const isPrimary = fmtId === previewFormatId;
            return (
              <button
                key={fmtId}
                type="button"
                onClick={() => handleExportFormat(fmtId)}
                disabled={exportingFormat !== null}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                  isPrimary
                    ? 'bg-[#064E3B] text-white border-[#064E3B] hover:bg-[#053B2C]'
                    : 'bg-[#F8FAF2] text-[#232721] border-[#DCE3CE] hover:border-[#064E3B]'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-xs font-bold truncate">
                    {spec.label}
                  </span>
                  <span
                    className={`block text-[11px] font-mono ${
                      isPrimary ? 'text-[#C4EC5B]' : 'text-slate-500'
                    }`}
                  >
                    {spec.dimensionsLabel}
                  </span>
                </div>
                <Download
                  className={`w-4 h-4 shrink-0 ${
                    isPrimary ? 'text-[#C4EC5B]' : 'text-[#064E3B]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* WhatsApp Sharing Section */}
      <div className="rounded-xl bg-[#F0F7DC] border border-[#C4DC78] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#053B2C]">
            <MessageCircle className="w-4 h-4 text-[#064E3B]" />
            WhatsApp Share Message
          </span>
          {customShareMessage !== null && (
            <button
              type="button"
              onClick={() => setCustomShareMessage(null)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#064E3B] hover:text-[#557200] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Sync with Form
            </button>
          )}
        </div>

        <textarea
          rows={4}
          value={shareMessage}
          onChange={(e) => setCustomShareMessage(e.target.value)}
          aria-label="WhatsApp fundraising message"
          className="w-full px-3 py-2 text-xs text-[#232721] bg-white border border-[#B8D166] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 resize-y"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-[#232721] bg-white border border-[#B8D166] hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#064E3B]" />
            Copy Message
          </button>

          <button
            type="button"
            onClick={handleOpenWhatsapp}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold text-[#053B2C] bg-[#A3CE00] hover:bg-[#93BA00] rounded-xl transition-colors cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Text
          </button>

          <button
            type="button"
            onClick={handleShareCardImage}
            disabled={exportingFormat !== null}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#053B2C] rounded-xl transition-colors cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5 text-[#C4EC5B]" />
            Share Card Image
          </button>
        </div>
      </div>

      {/* Direct Registration Portal Note */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
        <span>Official camp payment portal:</span>
        <a
          href={activePortalHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[#064E3B] hover:text-[#557200] transition-colors"
        >
          {draft.portalUrl.trim() || IVC_CONFIG.registrationHost}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
            feedback.type === 'success'
              ? 'bg-[#F0F7DC] border-[#C4DC78] text-[#053B2C]'
              : 'bg-slate-50 border-slate-200 text-[#232721]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#064E3B]" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#557200]" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}
    </div>
  );
};
