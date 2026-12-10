import React from 'react';
import { CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import { IVC_CONFIG, formatNaira } from '../config/ivcConfig';
import { FundraisingMetrics } from '../types/fundraising';
import { CountdownSnapshot } from '../utils/countdown';

interface DashboardStripProps {
  metrics: FundraisingMetrics;
  countdown: CountdownSnapshot;
  campEditionLabel: string;
  onOpenFeeModal: () => void;
  onResetSample: () => void;
  onClearDraft: () => void;
}

export const DashboardStrip: React.FC<DashboardStripProps> = ({
  metrics,
  countdown,
  campEditionLabel,
  onOpenFeeModal,
  onResetSample,
  onClearDraft,
}) => {
  return (
    <section className="mb-6 sm:mb-8 space-y-5">
      {/* Top Intro + Live Dec 25th Countdown Strip */}
      <div className="pb-5 border-b border-[#DCE3CE] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-[#232721] [text-wrap:balance]">
            {IVC_CONFIG.portalName}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-slate-600">
            Customize your Camp Fee Source Card, track how much remains toward {campEditionLabel}, add a scannable support QR code, and share directly on WhatsApp or print.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span dir="rtl" lang="ar" className="font-semibold text-[#064E3B]">
              {IVC_CONFIG.fixedThemeArabic}
            </span>
            <span aria-hidden="true">·</span>
            <span>{IVC_CONFIG.fixedDateEnglish}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenFeeModal}
              className="font-semibold text-[#064E3B] hover:text-[#557200] underline underline-offset-4 transition-colors cursor-pointer"
            >
              View Fees &amp; Official Flyer
            </button>
          </div>
        </div>

        {/* Live Flyer Countdown Module (Days · Hours · Minutes · Seconds to Dec 25th) */}
        <div
          aria-label="Live countdown to 117th IVC on December 25th"
          className="bg-[#A3CE00] border border-[#89B000] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 shrink-0"
        >
          <div className="text-left">
            <p className="text-[11px] font-extrabold font-display tracking-wide text-[#053B2C]">
              {countdown.status === 'upcoming'
                ? 'COUNTDOWN TO DEC. 25TH'
                : countdown.status === 'live'
                ? 'CAMP IS LIVE NOW'
                : '117TH IVC · DEC. 25TH'}
            </p>
            <p dir="rtl" lang="ar" className="text-xs font-bold text-[#064E3B]">
              {IVC_CONFIG.fixedHijriDate}
            </p>
          </div>

          {countdown.status === 'upcoming' && (
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: countdown.daysStr, label: 'Days' },
                { value: countdown.hoursStr, label: 'Hrs' },
                { value: countdown.minutesStr, label: 'Mins' },
                { value: countdown.secondsStr, label: 'Secs' },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="bg-[#064E3B] text-white rounded-xl px-2.5 py-1.5 min-w-[54px] text-center"
                >
                  <span className="block font-mono tabular-nums text-base sm:text-lg font-bold leading-tight">
                    {unit.value}
                  </span>
                  <span className="block text-[10px] font-semibold text-[#C4EC5B]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Fundraising Summary Dashboard Bar */}
      <div className="bg-white border border-[#DCE3CE] rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-bold font-display text-[#232721]">
              Fundraising Overview
            </h2>
            {metrics.isCompleted && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] bg-[#F0F7DC] border border-[#C4DC78] px-2.5 py-0.5 rounded-md">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Target Reached
              </span>
            )}
            <span className="text-xs text-slate-500">
              Auto-saved locally in this browser
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#064E3B] hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Load Sample
            </button>
            <button
              type="button"
              onClick={onClearDraft}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Form
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#F8FAF2] border border-[#E4ECD4] px-3.5 py-2.5">
            <span className="block text-xs font-medium text-slate-500">
              Fundraising Target
            </span>
            <span className="mt-0.5 block font-mono tabular-nums text-lg sm:text-xl font-bold text-[#232721]">
              {formatNaira(metrics.target)}
            </span>
          </div>

          <div className="rounded-xl bg-[#F0F7DC] border border-[#C4DC78] px-3.5 py-2.5">
            <span className="block text-xs font-medium text-[#053B2C]">
              Amount Raised
            </span>
            <span className="mt-0.5 block font-mono tabular-nums text-lg sm:text-xl font-bold text-[#064E3B]">
              {formatNaira(metrics.raised)}
            </span>
          </div>

          <div className="rounded-xl bg-[#064E3B] text-white px-3.5 py-2.5">
            <span className="block text-xs font-medium text-[#C4EC5B]">
              {metrics.isCompleted ? 'Balance Status' : 'Outstanding Balance'}
            </span>
            <span className="mt-0.5 block font-mono tabular-nums text-lg sm:text-xl font-bold">
              {metrics.isCompleted ? 'Completed' : formatNaira(metrics.outstanding)}
            </span>
          </div>

          <div className="rounded-xl bg-[#F8FAF2] border border-[#E4ECD4] px-3.5 py-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Progress
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#064E3B]">
                {metrics.percentageFormatted}
              </span>
            </div>
            <div className="mt-2 w-full h-2 bg-white rounded-full overflow-hidden border border-[#DCE3CE]">
              <div
                className="h-full bg-[#064E3B] transition-all duration-200"
                style={{ width: `${Math.min(100, metrics.percentage)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
