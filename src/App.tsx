import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Download } from 'lucide-react';
import {
  CARD_TEMPLATES,
  EXPORT_FORMATS,
  IVC_CONFIG,
  calculateFundraisingMetrics,
  createDefaultDraft,
  getCategoryById,
} from './config/ivcConfig';
import {
  ExportFormatId,
  FundraisingDraft,
  TemplateId,
} from './types/fundraising';
import {
  renderFundraisingCardToCanvas,
  sanitizeFilenameSegment,
} from './utils/canvasPostcard';
import { CountdownSnapshot, getCountdownSnapshot } from './utils/countdown';
import { DashboardStrip } from './components/DashboardStrip';
import { EditorWorkspace } from './components/EditorWorkspace';
import { PostcardPreviewPanel } from './components/PostcardPreviewPanel';
import { FeeScheduleModal } from './components/FeeScheduleModal';

const STORAGE_KEY = 'ivc_fundraising_draft_v1';

function loadSavedDraft(): FundraisingDraft {
  const defaults = createDefaultDraft();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<FundraisingDraft>;
    return {
      ...defaults,
      ...parsed,
    };
  } catch {
    return defaults;
  }
}

function saveDraftSafely(draft: FundraisingDraft) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // If photo DataURL exceeds browser quota, persist all text & settings without the custom DataURL
    try {
      const compactDraft: FundraisingDraft = {
        ...draft,
        photoDataUrl: draft.isCustomPhoto ? '' : draft.photoDataUrl,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compactDraft));
    } catch {
      // Ignore storage quota / privacy mode blocks silently
    }
  }
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputType, 0.88));
      };
      img.onerror = () => reject(new Error('Unable to load image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [draft, setDraft] = useState<FundraisingDraft>(() => loadSavedDraft());
  const [previewFormatId, setPreviewFormatId] =
    useState<ExportFormatId>('instagram_square');

  const [photoImage, setPhotoImage] = useState<HTMLImageElement | null>(null);
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);

  const [isFeeModalOpen, setIsFeeModalOpen] = useState<boolean>(false);
  const [isPreviewVisible, setIsPreviewVisible] = useState<boolean>(true);
  const [fontsLoaded, setFontsLoaded] = useState<boolean>(false);
  const [cardPulse, setCardPulse] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<CountdownSnapshot>(() =>
    getCountdownSnapshot()
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewSectionRef = useRef<HTMLElement | null>(null);

  const metrics = useMemo(
    () =>
      calculateFundraisingMetrics(
        draft.targetAmount,
        draft.amountRaised,
        draft.allowOverTarget
      ),
    [draft.targetAmount, draft.amountRaised, draft.allowOverTarget]
  );

  // Persist draft automatically to localStorage
  useEffect(() => {
    saveDraftSafely(draft);
  }, [draft]);

  // Live 1-second countdown timer targeting December 25th, 2026 (00:00 WAT)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCountdown(getCountdownSnapshot());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Wait for Google Fonts before drawing canvas typography
  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (active) setFontsLoaded(true);
      });
    } else {
      setFontsLoaded(true);
    }
    return () => {
      active = false;
    };
  }, []);

  // Load official MSSN crest logo
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLogoImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setLogoImage(null);
    };
    img.src = IVC_CONFIG.logoPath;
    return () => {
      cancelled = true;
    };
  }, []);

  // Load active camper photo (or clear to null for initials monogram)
  useEffect(() => {
    if (!draft.photoDataUrl || !draft.photoDataUrl.trim()) {
      setPhotoImage(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setPhotoImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setPhotoImage(null);
    };
    img.src = draft.photoDataUrl;
    return () => {
      cancelled = true;
    };
  }, [draft.photoDataUrl]);

  // Render live canvas matching the selected preview format
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spec = EXPORT_FORMATS[previewFormatId];
    if (canvas.width !== spec.width) canvas.width = spec.width;
    if (canvas.height !== spec.height) canvas.height = spec.height;

    const frameId = window.requestAnimationFrame(() => {
      renderFundraisingCardToCanvas(canvas, {
        draft,
        countdown,
        logoImage,
        photoImage,
        formatId: previewFormatId,
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [draft, countdown, logoImage, photoImage, previewFormatId, fontsLoaded]);

  // Track preview visibility for mobile floating button
  useEffect(() => {
    const target = previewSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsPreviewVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const handleUpdateDraft = (
    patch: Partial<FundraisingDraft>,
    touchTimestamp: boolean = false
  ) => {
    setDraft((prev) => ({
      ...prev,
      ...patch,
      lastUpdatedAt: touchTimestamp ? Date.now() : prev.lastUpdatedAt,
    }));
  };

  const handleSelectCategory = (categoryId: string) => {
    const cat = getCategoryById(categoryId);
    setDraft((prev) => {
      const nextTarget =
        categoryId === 'custom' ? prev.targetAmount || cat.fee : cat.fee;
      const nextRaised = prev.allowOverTarget
        ? prev.amountRaised
        : Math.min(nextTarget, prev.amountRaised);
      return {
        ...prev,
        categoryId,
        targetAmount: nextTarget,
        amountRaised: nextRaised,
        lastUpdatedAt: Date.now(),
      };
    });
  };

  const handleSelectTemplate = (templateId: TemplateId) => {
    const tpl = CARD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setDraft((prev) => ({
      ...prev,
      templateId,
      accentColor: tpl.defaultAccent,
      backgroundStyle: tpl.defaultBackground,
      typographyPreset: tpl.defaultTypography,
    }));
  };

  const handleFileSelect = async (file: File) => {
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      handleUpdateDraft({
        photoDataUrl: dataUrl,
        isCustomPhoto: true,
        photoZoom: 1,
        photoOffsetX: 0,
        photoOffsetY: 0,
      });
    } catch {
      const fallbackUrl = URL.createObjectURL(file);
      handleUpdateDraft({
        photoDataUrl: fallbackUrl,
        isCustomPhoto: true,
        photoZoom: 1,
        photoOffsetX: 0,
        photoOffsetY: 0,
      });
    }
  };

  const handleResetToSamplePhoto = () => {
    handleUpdateDraft({
      photoDataUrl: IVC_CONFIG.defaultSampleAvatar,
      isCustomPhoto: false,
      photoZoom: 1,
      photoOffsetX: 0,
      photoOffsetY: 0,
    });
  };

  const handleRemovePhoto = () => {
    handleUpdateDraft({
      photoDataUrl: '',
      isCustomPhoto: false,
      photoZoom: 1,
      photoOffsetX: 0,
      photoOffsetY: 0,
    });
  };

  const handleResetSample = () => {
    setDraft(createDefaultDraft());
  };

  const handleClearDraft = () => {
    const base = createDefaultDraft();
    setDraft({
      ...base,
      fullName: '',
      areaCouncil: '',
      institution: '',
      courseOrDept: '',
      photoDataUrl: '',
      isCustomPhoto: false,
      personalMessage: '',
      tagline: '',
      amountRaised: 0,
      whatsappNumber: '',
      bankName: '',
      accountNumber: '',
      accountName: '',
      paymentInstructions: '',
      lastUpdatedAt: Date.now(),
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToPreview = () => {
    scrollToSection('preview-section');
    setCardPulse(true);
    window.setTimeout(() => setCardPulse(false), 650);
  };

  const handleTopBarDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spec = EXPORT_FORMATS[previewFormatId];
    const filename = `IVC-Fee-Source-Card-${sanitizeFilenameSegment(
      draft.fullName
    )}-${spec.width}x${spec.height}.png`;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png', 1.0);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeEditionLabel = draft.lockOfficialCampDetails
    ? '117th IVC'
    : draft.campEdition.trim() || 'IVC';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF2] text-[#232721]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DCE3CE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-extrabold font-display tracking-tight text-[#064E3B] whitespace-nowrap shrink-0"
          >
            <img
              src={IVC_CONFIG.logoPath}
              alt="MSSN Official Crest"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-contain border border-[#DCE3CE] bg-white p-0.5 shrink-0"
            />
            <span>{IVC_CONFIG.portalName}</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => scrollToSection('form-section')}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Card Editor
            </button>
            <button
              type="button"
              onClick={() => setIsFeeModalOpen(true)}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fee Schedule &amp; Flyer
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('preview-section')}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Preview &amp; Export
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleTopBarDownload}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#053B2C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#C4EC5B]" />
              Download PNG
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main
        id="top"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
      >
        <DashboardStrip
          metrics={metrics}
          countdown={countdown}
          campEditionLabel={activeEditionLabel}
          onOpenFeeModal={() => setIsFeeModalOpen(true)}
          onResetSample={handleResetSample}
          onClearDraft={handleClearDraft}
        />

        {/* Split-Screen Grid: 5-Tab Editor (Left) + Live Card Preview & Exports (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <EditorWorkspace
            draft={draft}
            metrics={metrics}
            onUpdateDraft={handleUpdateDraft}
            onSelectCategory={handleSelectCategory}
            onSelectTemplate={handleSelectTemplate}
            onFileSelect={handleFileSelect}
            onResetToSamplePhoto={handleResetToSamplePhoto}
            onRemovePhoto={handleRemovePhoto}
            onJumpToPreview={handleJumpToPreview}
          />

          <section
            id="preview-section"
            ref={previewSectionRef}
            aria-label="Live Camp Fee Source Card Preview"
            className={`lg:col-span-7 scroll-mt-20 lg:sticky lg:top-24 transition-transform duration-200 ${
              cardPulse ? 'scale-[1.01]' : 'scale-100'
            }`}
          >
            <PostcardPreviewPanel
              canvasRef={canvasRef}
              draft={draft}
              metrics={metrics}
              countdown={countdown}
              logoImage={logoImage}
              photoImage={photoImage}
              previewFormatId={previewFormatId}
              onPreviewFormatChange={setPreviewFormatId}
            />
          </section>
        </div>
      </main>

      {/* Charcoal Footer */}
      <footer className="border-t-4 border-[#A3CE00] bg-[#232721] text-slate-300 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-white font-medium">
            {IVC_CONFIG.portalName} · MSSN Lagos State Area Unit
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={IVC_CONFIG.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#C4EC5B] hover:text-white transition-colors"
            >
              {IVC_CONFIG.registrationHost}
            </a>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <a
              href={`https://${IVC_CONFIG.websiteUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              {IVC_CONFIG.websiteUrl}
            </a>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <button
              type="button"
              onClick={() => setIsFeeModalOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Fee Schedule &amp; Flyer
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Floating "Preview & Download" Button */}
      {!isPreviewVisible && (
        <div className="lg:hidden fixed bottom-4 right-4 z-40">
          <button
            type="button"
            onClick={() => scrollToSection('preview-section')}
            className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-[#064E3B] text-white text-sm font-semibold shadow-lg shadow-[#064E3B]/25 hover:bg-[#053B2C] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#C4EC5B]" />
            Preview &amp; Export
          </button>
        </div>
      )}

      {/* Fee Schedule Reference Modal */}
      <FeeScheduleModal
        isOpen={isFeeModalOpen}
        selectedCategoryId={draft.categoryId}
        onSelectCategory={handleSelectCategory}
        onClose={() => setIsFeeModalOpen(false)}
      />
    </div>
  );
}
