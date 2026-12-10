import React, { useState } from 'react';
import {
  User,
  Flag,
  Coins,
  Palette,
  QrCode,
  Lock,
  Unlock,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  CARD_TEMPLATES,
  IVC_CONFIG,
  formatLocalTimestamp,
  formatNaira,
} from '../config/ivcConfig';
import {
  BackgroundStyle,
  ContactMethod,
  FundraisingDraft,
  FundraisingMetrics,
  QrPlacementPreset,
  QrSizePreset,
  TemplateId,
  TypographyPreset,
} from '../types/fundraising';
import { normalizeDonationUrl } from '../utils/qrCanvas';
import { PhotoUploadCropper } from './PhotoUploadCropper';

type EditorTabId = 'personal' | 'campaign' | 'fundraising' | 'design' | 'support';

const EDITOR_TABS: { id: EditorTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'personal', label: 'Personal', icon: User },
  { id: 'campaign', label: 'Campaign', icon: Flag },
  { id: 'fundraising', label: 'Fundraising', icon: Coins },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'support', label: 'Transfer & QR', icon: QrCode },
];

const CONTACT_METHODS: ContactMethod[] = [
  'Bank Transfer & WhatsApp',
  'WhatsApp',
  'Phone Call',
  'Official Portal',
];

const BACKGROUND_STYLES: { id: BackgroundStyle; label: string; desc: string }[] = [
  { id: 'warm_cream', label: 'Warm Cream', desc: 'Soft off-white paper tint' },
  { id: 'clean', label: 'Crisp White', desc: 'Pure clean studio card' },
  { id: 'geometric_pattern', label: 'Islamic Pattern', desc: 'Subtle geometric lattice' },
  { id: 'deep_emerald', label: 'Deep Emerald', desc: 'Rich dark emerald backdrop' },
];

const TYPOGRAPHY_OPTIONS: { id: TypographyPreset; label: string; sample: string }[] = [
  { id: 'modern_sans', label: 'Modern Sans', sample: 'Outfit + Plus Jakarta' },
  { id: 'editorial_serif', label: 'Editorial Serif', sample: 'Playfair + Plus Jakarta' },
  { id: 'geometric_bold', label: 'Geometric Bold', sample: 'Bricolage + Plus Jakarta' },
];

interface EditorWorkspaceProps {
  draft: FundraisingDraft;
  metrics: FundraisingMetrics;
  onUpdateDraft: (patch: Partial<FundraisingDraft>, touchTimestamp?: boolean) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onFileSelect: (file: File) => void;
  onResetToSamplePhoto: () => void;
  onRemovePhoto: () => void;
  onJumpToPreview: () => void;
}

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  draft,
  metrics,
  onUpdateDraft,
  onSelectCategory,
  onSelectTemplate,
  onFileSelect,
  onResetToSamplePhoto,
  onRemovePhoto,
  onJumpToPreview,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTabId>('personal');

  const activeTabIndex = EDITOR_TABS.findIndex((t) => t.id === activeTab);
  const currentTemplate =
    CARD_TEMPLATES.find((t) => t.id === draft.templateId) ?? CARD_TEMPLATES[0];

  const normalizedDonation = normalizeDonationUrl(draft.donationUrl);
  const normalizedPortal = normalizeDonationUrl(draft.portalUrl);

  const handleTargetChange = (rawVal: string) => {
    const parsed = Number(rawVal);
    const nextTarget = !Number.isFinite(parsed) || parsed < 0 ? 0 : Math.round(parsed);
    const nextRaised = draft.allowOverTarget
      ? draft.amountRaised
      : Math.min(nextTarget, draft.amountRaised);
    onUpdateDraft(
      {
        categoryId: 'custom',
        targetAmount: nextTarget,
        amountRaised: nextRaised,
      },
      true
    );
  };

  const handleRaisedChange = (rawVal: string) => {
    const parsed = Number(rawVal);
    const clean = !Number.isFinite(parsed) || parsed < 0 ? 0 : Math.round(parsed);
    const nextRaised = draft.allowOverTarget
      ? clean
      : Math.min(draft.targetAmount, clean);
    onUpdateDraft({ amountRaised: nextRaised }, true);
  };

  const handleAllowOverTargetChange = (allowed: boolean) => {
    const nextRaised = allowed
      ? draft.amountRaised
      : Math.min(draft.targetAmount, draft.amountRaised);
    onUpdateDraft({ allowOverTarget: allowed, amountRaised: nextRaised }, true);
  };

  const goPrev = () => {
    if (activeTabIndex > 0) {
      setActiveTab(EDITOR_TABS[activeTabIndex - 1].id);
    }
  };

  const goNext = () => {
    if (activeTabIndex < EDITOR_TABS.length - 1) {
      setActiveTab(EDITOR_TABS[activeTabIndex + 1].id);
    } else {
      onJumpToPreview();
    }
  };

  return (
    <section
      id="form-section"
      aria-label="Fundraising Card Editor"
      className="lg:col-span-5 scroll-mt-20 bg-white border border-[#DCE3CE] rounded-2xl shadow-xs overflow-hidden"
    >
      {/* Section Tabs Header */}
      <div className="border-b border-[#DCE3CE] bg-[#F8FAF2] px-3 pt-3 pb-2">
        <div
          role="tablist"
          aria-label="Card editor sections"
          className="grid grid-cols-5 gap-1"
        >
          {EDITOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-1.5 py-2 rounded-xl text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#064E3B] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#064E3B] hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* 1. PERSONAL INFORMATION */}
        {activeTab === 'personal' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold font-display text-[#232721]">
                Personal Information
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add your name, portrait, and branch details shown on the card.
              </p>
            </div>

            <PhotoUploadCropper
              photoUrl={draft.photoDataUrl}
              isCustomPhoto={draft.isCustomPhoto}
              fullName={draft.fullName}
              zoom={draft.photoZoom}
              offsetX={draft.photoOffsetX}
              offsetY={draft.photoOffsetY}
              frameShape={draft.photoShape}
              onFileSelect={onFileSelect}
              onResetToSample={onResetToSamplePhoto}
              onRemovePhoto={onRemovePhoto}
              onZoomChange={(photoZoom) => onUpdateDraft({ photoZoom })}
              onOffsetChange={(photoOffsetX, photoOffsetY) =>
                onUpdateDraft({ photoOffsetX, photoOffsetY })
              }
              onFrameShapeChange={(photoShape) => onUpdateDraft({ photoShape })}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="full-name"
                className="block text-sm font-semibold text-[#232721]"
              >
                Full Name
              </label>
              <input
                id="full-name"
                type="text"
                maxLength={60}
                value={draft.fullName}
                onChange={(e) => onUpdateDraft({ fullName: e.target.value })}
                placeholder="e.g., Adekunle AbdulMuheez"
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="area-council"
                className="block text-sm font-semibold text-[#232721]"
              >
                Area Council / Branch
              </label>
              <input
                id="area-council"
                type="text"
                list="area-council-options"
                maxLength={55}
                value={draft.areaCouncil}
                onChange={(e) => onUpdateDraft({ areaCouncil: e.target.value })}
                placeholder="e.g., Alimosho Area Council"
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
              />
              <datalist id="area-council-options">
                {IVC_CONFIG.areaCouncilSuggestions.map((council) => (
                  <option key={council} value={council} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="institution"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Institution / School <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="institution"
                  type="text"
                  maxLength={65}
                  value={draft.institution}
                  onChange={(e) => onUpdateDraft({ institution: e.target.value })}
                  placeholder="e.g., University of Lagos"
                  className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="course-dept"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Course / Dept. <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="course-dept"
                  type="text"
                  maxLength={55}
                  value={draft.courseOrDept}
                  onChange={(e) => onUpdateDraft({ courseOrDept: e.target.value })}
                  placeholder="e.g., Computer Science · 300L"
                  className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. CAMPAIGN INFORMATION */}
        {activeTab === 'campaign' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold font-display text-[#232721]">
                Campaign Details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your camp category, personal message, and official camp details.
              </p>
            </div>

            {/* Category / Fee Preset */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="category-select"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Category / Cadre
                </label>
                <span className="font-mono tabular-nums text-xs font-bold text-[#064E3B]">
                  Target: {formatNaira(draft.targetAmount)}
                </span>
              </div>
              <select
                id="category-select"
                value={draft.categoryId}
                onChange={(e) => onSelectCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B] cursor-pointer"
              >
                {IVC_CONFIG.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.id === 'custom'
                      ? cat.label
                      : `${cat.label} — ${formatNaira(cat.fee)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Personal Fundraising Message */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="supporter-note"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Personal Fundraising Message
                </label>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {draft.personalMessage.length}/220
                </span>
              </div>
              <textarea
                id="supporter-note"
                rows={4}
                maxLength={220}
                value={draft.personalMessage}
                onChange={(e) => onUpdateDraft({ personalMessage: e.target.value })}
                placeholder="Write a warm note explaining why you are raising support for IVC..."
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B] resize-none"
              />
            </div>

            {/* Optional Tagline / Dua */}
            <div className="space-y-2">
              <label
                htmlFor="camp-tagline"
                className="block text-sm font-semibold text-[#232721]"
              >
                Optional Tagline / Dua
              </label>
              <input
                id="camp-tagline"
                type="text"
                maxLength={90}
                value={draft.tagline}
                onChange={(e) => onUpdateDraft({ tagline: e.target.value })}
                placeholder="Preparing for the Secured Nation, anchored in faith."
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
              />
              <div className="flex flex-wrap gap-1.5">
                {IVC_CONFIG.taglinePresets.map((preset) => {
                  const isActive = draft.tagline.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateDraft({ tagline: preset })}
                      className={`text-left text-[11px] px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#064E3B] text-white border-[#064E3B]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Official Camp Portal URL */}
            <div className="space-y-1.5">
              <label
                htmlFor="portal-url"
                className="block text-sm font-semibold text-[#232721]"
              >
                Official Camp Portal URL
              </label>
              <input
                id="portal-url"
                type="url"
                value={draft.portalUrl}
                onChange={(e) => onUpdateDraft({ portalUrl: e.target.value })}
                placeholder="https://camp.mssnlagos.net"
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
              />
              {!normalizedPortal && draft.portalUrl.trim() && (
                <p className="text-xs text-amber-700">
                  Enter a full web address such as https://camp.mssnlagos.net
                </p>
              )}
            </div>

            {/* Official 117th IVC Details (Locked by Default, English & Arabic) */}
            <div className="rounded-xl bg-[#F8FAF2] border border-[#DCE3CE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B]">
                  {draft.lockOfficialCampDetails ? (
                    <Lock className="w-3.5 h-3.5 text-[#557200]" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5 text-[#D97706]" />
                  )}
                  Official 117th IVC Details
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDraft({
                      lockOfficialCampDetails: !draft.lockOfficialCampDetails,
                    })
                  }
                  className="text-xs font-semibold text-[#064E3B] hover:text-[#557200] underline underline-offset-4 cursor-pointer"
                >
                  {draft.lockOfficialCampDetails ? 'Customize text' : 'Lock official details'}
                </button>
              </div>

              {draft.lockOfficialCampDetails ? (
                <>
                  <div className="space-y-1 text-xs text-[#232721]">
                    <p className="font-semibold text-[#064E3B]">
                      {IVC_CONFIG.fixedEditionEnglish} · {IVC_CONFIG.fixedThemeEnglish}
                    </p>
                    <p>
                      Date: {IVC_CONFIG.fixedHijriDate} · {IVC_CONFIG.fixedDateEnglish}
                    </p>
                    <p>Location: {IVC_CONFIG.fixedVenueEnglish}</p>
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="pt-2 border-t border-[#DCE3CE] space-y-1 text-right text-xs text-[#232721]"
                  >
                    <p className="font-bold text-[#064E3B]">
                      {IVC_CONFIG.fixedEditionArabic} · {IVC_CONFIG.fixedThemeArabic}
                    </p>
                    <p>التاريخ: {IVC_CONFIG.fixedDateArabic}</p>
                    <p>المكان: {IVC_CONFIG.fixedVenueArabic}</p>
                  </div>
                </>
              ) : (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="camp-edition" className="block text-xs font-semibold text-[#232721]">
                        Camp Edition
                      </label>
                      <input
                        id="camp-edition"
                        type="text"
                        maxLength={40}
                        value={draft.campEdition}
                        onChange={(e) => onUpdateDraft({ campEdition: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="camp-name" className="block text-xs font-semibold text-[#232721]">
                        Camp / Event Name
                      </label>
                      <input
                        id="camp-name"
                        type="text"
                        maxLength={60}
                        value={draft.campName}
                        onChange={(e) => onUpdateDraft({ campName: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="camp-dates-custom" className="block text-xs font-semibold text-[#232721]">
                      Camp Dates (optional override)
                    </label>
                    <input
                      id="camp-dates-custom"
                      type="text"
                      maxLength={80}
                      value={draft.campDatesCustom}
                      onChange={(e) => onUpdateDraft({ campDatesCustom: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="camp-location-custom" className="block text-xs font-semibold text-[#232721]">
                      Camp Location
                    </label>
                    <input
                      id="camp-location-custom"
                      type="text"
                      maxLength={80}
                      value={draft.campLocationCustom}
                      onChange={(e) => onUpdateDraft({ campLocationCustom: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. FUNDRAISING SETTINGS */}
        {activeTab === 'fundraising' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold font-display text-[#232721]">
                Fundraising Settings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All balances, percentages, and milestones calculate automatically as you type.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="target-amount"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Fundraising Target (₦)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-500 text-sm">
                    ₦
                  </span>
                  <input
                    id="target-amount"
                    type="number"
                    min={0}
                    step={500}
                    value={draft.targetAmount}
                    onChange={(e) => handleTargetChange(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 font-mono tabular-nums text-sm font-semibold text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Preset category fees: ₦12k, ₦20k, or ₦30k.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="amount-have"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Amount Already Raised (₦)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-500 text-sm">
                    ₦
                  </span>
                  <input
                    id="amount-have"
                    type="number"
                    min={0}
                    step={500}
                    value={draft.amountRaised}
                    onChange={(e) => handleRaisedChange(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 font-mono tabular-nums text-sm font-semibold text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  {draft.allowOverTarget
                    ? 'Amounts above target are enabled.'
                    : 'Capped at target amount unless over-target is enabled.'}
                </p>
              </div>
            </div>

            {/* Live Calculation Card */}
            <div className="rounded-xl bg-[#F0F7DC] border border-[#C4DC78] p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white/85 border border-[#D4E69C] rounded-lg px-3 py-2">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Target
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#232721]">
                    {formatNaira(metrics.target)}
                  </span>
                </div>
                <div className="bg-white/85 border border-[#D4E69C] rounded-lg px-3 py-2">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Raised
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#064E3B]">
                    {formatNaira(metrics.raised)}
                  </span>
                </div>
                <div className="bg-[#064E3B] text-white rounded-lg px-3 py-2">
                  <span className="block text-[11px] font-medium text-[#C4EC5B]">
                    Outstanding
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold">
                    {formatNaira(metrics.outstanding)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#053B2C]">
                  <span>
                    {metrics.isCompleted
                      ? 'Campaign goal reached! Alhamdulillah.'
                      : `${metrics.percentageFormatted} of target raised`}
                  </span>
                  <span className="font-mono tabular-nums">
                    {metrics.percentageFormatted}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-white/80 rounded-full overflow-hidden border border-[#D4E69C]">
                  <div
                    className="h-full bg-[#064E3B] transition-all duration-200"
                    style={{ width: `${Math.min(100, metrics.percentage)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Small Transfer Details (Optional, displayed on card) */}
            <div className="rounded-xl bg-[#F8FAF2] border border-[#DCE3CE] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-sm font-semibold text-[#232721]">
                    Transfer Details <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <span className="block text-xs text-slate-500">
                    Add your account info so supporters can transfer directly from the card.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="fund-bank-name" className="block text-xs font-semibold text-[#232721]">
                    Bank / Wallet Name
                  </label>
                  <input
                    id="fund-bank-name"
                    type="text"
                    maxLength={40}
                    value={draft.bankName}
                    onChange={(e) => onUpdateDraft({ bankName: e.target.value })}
                    placeholder="e.g., GTBank / OPay / Kuda"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="fund-acct-number" className="block text-xs font-semibold text-[#232721]">
                    Account Number
                  </label>
                  <input
                    id="fund-acct-number"
                    type="text"
                    inputMode="numeric"
                    maxLength={20}
                    value={draft.accountNumber}
                    onChange={(e) => onUpdateDraft({ accountNumber: e.target.value })}
                    placeholder="e.g., 0123456789"
                    className="w-full px-3 py-2 font-mono text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="fund-acct-name" className="block text-xs font-semibold text-[#232721]">
                  Account Name
                </label>
                <input
                  id="fund-acct-name"
                  type="text"
                  maxLength={55}
                  value={draft.accountName}
                  onChange={(e) => onUpdateDraft({ accountName: e.target.value })}
                  placeholder="e.g., Adekunle AbdulMuheez"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>
            </div>

            {/* Toggles & Milestones */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowOverTarget}
                  onChange={(e) => handleAllowOverTargetChange(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#064E3B] rounded cursor-pointer"
                />
                <span className="text-xs text-[#232721]">
                  <strong className="font-semibold block">Allow exceeding fundraising target</strong>
                  <span className="text-slate-500">
                    Enable this if extra support goes toward camp transport or another camper.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showMilestones}
                  onChange={(e) => onUpdateDraft({ showMilestones: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-[#064E3B] rounded cursor-pointer"
                />
                <span className="text-xs text-[#232721]">
                  <strong className="font-semibold block">Show Contribution Milestones (25% / 50% / 75% / 100%)</strong>
                  <span className="text-slate-500">
                    Displays progress milestones right beneath the progress bar on your card.
                  </span>
                </span>
              </label>

              {draft.showMilestones && (
                <div className="grid grid-cols-4 gap-2 pl-7">
                  {metrics.milestones.map((m) => (
                    <div
                      key={m.percent}
                      className={`rounded-lg border px-2 py-1.5 text-center ${
                        m.reached
                          ? 'bg-[#064E3B] border-[#064E3B] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <span className="block font-mono text-xs font-bold">
                        {m.percent}%
                      </span>
                      <span className="block font-mono text-[10px] opacity-85">
                        {formatNaira(m.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showLastUpdated}
                  onChange={(e) => onUpdateDraft({ showLastUpdated: e.target.checked })}
                  className="mt-0.5 w-4 h-4 accent-[#064E3B] rounded cursor-pointer"
                />
                <span className="text-xs text-[#232721]">
                  <strong className="font-semibold block">Display local last-updated timestamp on card</strong>
                  <span className="text-slate-500">
                    Last updated by user: {formatLocalTimestamp(draft.lastUpdatedAt)}
                  </span>
                </span>
              </label>
            </div>
          </div>
        )}

        {/* 4. DESIGN CUSTOMIZATION */}
        {activeTab === 'design' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold font-display text-[#232721]">
                Card Design &amp; Templates
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Switch templates anytime without losing your entered details.
              </p>
            </div>

            {/* 4 Distinct Design Templates */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#232721]">
                Template Style
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CARD_TEMPLATES.map((tpl) => {
                  const isActive = draft.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onSelectTemplate(tpl.id)}
                      className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#064E3B] bg-[#F0F7DC] ring-1 ring-[#064E3B]'
                          : 'border-slate-200 bg-white hover:border-[#89B000]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#232721]">
                          {tpl.name}
                        </span>
                        {isActive && (
                          <Check className="w-4 h-4 text-[#064E3B] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-snug">
                        {tpl.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color Swatches + Picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="accent-color-picker"
                  className="text-sm font-semibold text-[#232721]"
                >
                  Accent Color
                </label>
                <span className="font-mono text-xs text-slate-500 uppercase">
                  {draft.accentColor}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {currentTemplate.swatches.map((swatch) => {
                  const isSelected =
                    draft.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => onUpdateDraft({ accentColor: swatch.hex })}
                      title={swatch.label}
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[#064E3B] bg-[#F8FAF2] text-[#064E3B] font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      {swatch.label}
                    </button>
                  );
                })}
                <label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer hover:border-slate-300">
                  <input
                    id="accent-color-picker"
                    type="color"
                    value={draft.accentColor}
                    onChange={(e) => onUpdateDraft({ accentColor: e.target.value })}
                    className="w-5 h-5 p-0 border-0 bg-transparent cursor-pointer"
                  />
                  Custom
                </label>
              </div>
            </div>

            {/* Background Style */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#232721]">
                Card Background
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {BACKGROUND_STYLES.map((bg) => {
                  const isActive = draft.backgroundStyle === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onUpdateDraft({ backgroundStyle: bg.id })}
                      className={`text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#064E3B] bg-[#F0F7DC]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-xs font-bold text-[#232721]">
                        {bg.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        {bg.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography Combinations */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[#232721]">
                Typography Pairing
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {TYPOGRAPHY_OPTIONS.map((font) => {
                  const isActive = draft.typographyPreset === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onUpdateDraft({ typographyPreset: font.id })}
                      className={`text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#064E3B] bg-[#F0F7DC]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-xs font-bold text-[#232721]">
                        {font.label}
                      </span>
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        {font.sample}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 5. TRANSFER DETAILS, QR CODE & SUPPORT INFORMATION */}
        {activeTab === 'support' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-bold font-display text-[#232721]">
                Transfer Details, QR &amp; Support
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Add your small transfer details, contact info, and a scannable QR code pointing to your support link.
              </p>
            </div>

            {/* Dedicated Small Transfer Details Box */}
            <div className="rounded-xl bg-[#F0F7DC] border border-[#C4DC78] p-4 space-y-3">
              <div>
                <span className="block text-sm font-bold text-[#053B2C]">
                  Bank / Transfer Details
                </span>
                <span className="block text-xs text-[#053B2C]/80">
                  Shown clearly on the card and included in your WhatsApp message.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="support-bank-name" className="block text-xs font-semibold text-[#232721]">
                    Bank / Wallet Name
                  </label>
                  <input
                    id="support-bank-name"
                    type="text"
                    maxLength={40}
                    value={draft.bankName}
                    onChange={(e) => onUpdateDraft({ bankName: e.target.value })}
                    placeholder="e.g., GTBank / OPay / PalmPay"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#B8D166] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="support-acct-number" className="block text-xs font-semibold text-[#232721]">
                    Account Number
                  </label>
                  <input
                    id="support-acct-number"
                    type="text"
                    inputMode="numeric"
                    maxLength={20}
                    value={draft.accountNumber}
                    onChange={(e) => onUpdateDraft({ accountNumber: e.target.value })}
                    placeholder="e.g., 0123456789"
                    className="w-full px-3 py-2 font-mono text-xs bg-white border border-[#B8D166] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="support-acct-name" className="block text-xs font-semibold text-[#232721]">
                  Account Name
                </label>
                <input
                  id="support-acct-name"
                  type="text"
                  maxLength={55}
                  value={draft.accountName}
                  onChange={(e) => onUpdateDraft({ accountName: e.target.value })}
                  placeholder="e.g., Adekunle AbdulMuheez"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#B8D166] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="payment-instructions"
                  className="block text-xs font-semibold text-[#232721]"
                >
                  Short Transfer / Payment Note <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="payment-instructions"
                  type="text"
                  maxLength={120}
                  value={draft.paymentInstructions}
                  onChange={(e) => onUpdateDraft({ paymentInstructions: e.target.value })}
                  placeholder="e.g., Send receipt on WhatsApp after transfer"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#B8D166] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-method"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  Preferred Contact Method
                </label>
                <select
                  id="contact-method"
                  value={draft.contactMethod}
                  onChange={(e) =>
                    onUpdateDraft({ contactMethod: e.target.value as ContactMethod })
                  }
                  className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B] cursor-pointer"
                >
                  {CONTACT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="whatsapp-number"
                  className="block text-sm font-semibold text-[#232721]"
                >
                  WhatsApp / Phone Number
                </label>
                <input
                  id="whatsapp-number"
                  type="tel"
                  maxLength={28}
                  value={draft.whatsappNumber}
                  onChange={(e) => onUpdateDraft({ whatsappNumber: e.target.value })}
                  placeholder="+234 800 000 0000"
                  className="w-full px-3.5 py-2.5 font-mono text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="donation-url"
                className="block text-sm font-semibold text-[#232721]"
              >
                Donation / Payment Destination URL
              </label>
              <input
                id="donation-url"
                type="url"
                value={draft.donationUrl}
                onChange={(e) => onUpdateDraft({ donationUrl: e.target.value })}
                placeholder="https://camp.mssnlagos.net"
                className="w-full px-3.5 py-2.5 text-sm text-[#232721] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 focus:border-[#064E3B]"
              />
              {normalizedDonation ? (
                <p className="inline-flex items-center gap-1.5 text-xs text-[#064E3B] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  QR code encodes: <span className="font-mono truncate max-w-[260px]">{normalizedDonation}</span>
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-xs text-amber-700 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Enter a valid URL (e.g., https://camp.mssnlagos.net) to render the QR code.
                </p>
              )}
            </div>

            {/* QR Customization Box */}
            <div className="rounded-xl bg-[#F8FAF2] border border-[#DCE3CE] p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="block text-sm font-semibold text-[#232721]">
                    Display QR Code on Card
                  </span>
                  <span className="block text-xs text-slate-500">
                    Scannable QR linking directly to your support URL
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#064E3B]">
                  <input
                    type="checkbox"
                    checked={draft.showQrCode}
                    onChange={(e) => onUpdateDraft({ showQrCode: e.target.checked })}
                    className="w-4 h-4 accent-[#064E3B] rounded cursor-pointer"
                  />
                  {draft.showQrCode ? 'Shown' : 'Hidden'}
                </label>
              </div>

              {draft.showQrCode && (
                <div className="space-y-3 pt-2 border-t border-[#DCE3CE]">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="qr-size" className="block text-xs font-semibold text-[#232721]">
                        QR Size
                      </label>
                      <select
                        id="qr-size"
                        value={draft.qrSize}
                        onChange={(e) =>
                          onUpdateDraft({ qrSize: e.target.value as QrSizePreset })
                        }
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg cursor-pointer"
                      >
                        <option value="compact">Compact</option>
                        <option value="standard">Standard</option>
                        <option value="large">Large</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="qr-placement" className="block text-xs font-semibold text-[#232721]">
                        Placement
                      </label>
                      <select
                        id="qr-placement"
                        value={draft.qrPlacement}
                        onChange={(e) =>
                          onUpdateDraft({
                            qrPlacement: e.target.value as QrPlacementPreset,
                          })
                        }
                        className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg cursor-pointer"
                      >
                        <option value="fee_panel">Inside Fee Box</option>
                        <option value="profile_side">Beside Profile</option>
                        <option value="footer_right">Bottom Right</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="qr-instruction" className="block text-xs font-semibold text-[#232721]">
                      QR Instruction Label
                    </label>
                    <input
                      id="qr-instruction"
                      type="text"
                      maxLength={24}
                      value={draft.qrInstruction}
                      onChange={(e) => onUpdateDraft({ qrInstruction: e.target.value })}
                      placeholder="SCAN TO SUPPORT"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section Footer Navigation */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={activeTabIndex === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Previous
          </button>

          <span className="text-xs font-mono text-slate-400">
            Step {activeTabIndex + 1} / {EDITOR_TABS.length}
          </span>

          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#053B2C] rounded-xl transition-colors cursor-pointer"
          >
            {activeTabIndex === EDITOR_TABS.length - 1 ? 'View Card Preview' : 'Next Step'}
            <ArrowRight className="w-3.5 h-3.5 text-[#C4EC5B]" />
          </button>
        </div>
      </div>
    </section>
  );
};
