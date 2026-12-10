import React, { useState } from 'react';
import { X, Check, ExternalLink, Phone } from 'lucide-react';
import { IVC_CONFIG, formatNaira } from '../config/ivcConfig';

interface FeeScheduleModalProps {
  isOpen: boolean;
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  onClose: () => void;
}

export const FeeScheduleModal: React.FC<FeeScheduleModalProps> = ({
  isOpen,
  selectedCategoryId,
  onSelectCategory,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'fees' | 'flyer'>('fees');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fee-schedule-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-[#064E3B] text-white border-b-4 border-[#A3CE00] shrink-0">
          <div>
            <h2 id="fee-schedule-title" className="text-lg font-bold font-display">
              117th IVC Fee Schedule &amp; Camp Info
            </h2>
            <p className="text-xs text-[#D9F99D] mt-0.5">
              {IVC_CONFIG.portalName} · {IVC_CONFIG.fixedThemeEnglish}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fee schedule"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-100 flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('fees')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'fees'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fee Schedule &amp; Enquiries
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('flyer')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'flyer'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Official Camp Flyer
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {activeTab === 'fees' ? (
            <>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {IVC_CONFIG.categories.map((cat) => {
                  const isSelected = cat.id === selectedCategoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        onClose();
                      }}
                      className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#A3CE00]/15'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#232721]">
                            {cat.label}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B]">
                              <Check className="w-3.5 h-3.5" />
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {cat.description}
                        </p>
                      </div>
                      <div className="font-mono tabular-nums text-base font-bold text-[#064E3B] shrink-0">
                        {formatNaira(cat.fee)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3 text-xs text-slate-600 pt-1">
                <div>
                  <p className="font-semibold text-[#232721] mb-1.5">
                    Camp fee covers (subject to availability):
                  </p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                    {IVC_CONFIG.feeIncludes.map((item) => (
                      <span key={item} className="inline-flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#6D9400]" />
                        {item}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {IVC_CONFIG.bottomCaveat}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="font-semibold text-[#232721] mb-1">
                      Dates &amp; Venue (Fixed)
                    </p>
                    <p dir="rtl" lang="ar" className="text-[#064E3B] font-semibold">
                      {IVC_CONFIG.fixedDateArabic}
                    </p>
                    <p dir="rtl" lang="ar" className="text-[#064E3B] mt-0.5">
                      {IVC_CONFIG.fixedVenueArabic}
                    </p>
                    <p className="mt-1 text-slate-500">
                      {IVC_CONFIG.fixedDateEnglish} · {IVC_CONFIG.fixedVenueEnglish}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#232721] mb-1">
                      Info &amp; Enquiries
                    </p>
                    <div className="space-y-0.5 font-mono tabular-nums">
                      {IVC_CONFIG.enquiryPhones.map((phone) => (
                        <a
                          key={phone}
                          href={`tel:${phone.replace(/\s+/g, '')}`}
                          className="flex items-center gap-1.5 text-slate-700 hover:text-[#064E3B]"
                        >
                          <Phone className="w-3 h-3 text-[#6D9400]" />
                          {phone}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Official registration &amp; payment portal:
                  </span>
                  <a
                    href={IVC_CONFIG.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#064E3B] hover:text-[#557200] underline underline-offset-4"
                  >
                    {IVC_CONFIG.registrationHost}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl overflow-hidden border border-[#DCE3CE] bg-[#F8FAF2]">
                <img
                  src={IVC_CONFIG.officialFlyerPath}
                  alt="Official MSSN Lagos 117th IVC Flyer"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto block"
                />
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
                <span>{IVC_CONFIG.officeAddress}</span>
                <a
                  href={IVC_CONFIG.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#064E3B] hover:text-[#557200] whitespace-nowrap shrink-0"
                >
                  Register at {IVC_CONFIG.registrationHost}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
