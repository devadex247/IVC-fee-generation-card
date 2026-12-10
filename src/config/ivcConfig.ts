import {
  ExportFormatId,
  ExportFormatSpec,
  FundraisingDraft,
  FundraisingMetrics,
  TemplateId,
} from '../types/fundraising';

export interface CampCategoryConfig {
  id: string;
  label: string;
  shortLabel: string;
  fee: number;
  description: string;
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  subtitle: string;
  defaultAccent: string;
  defaultBackground: FundraisingDraft['backgroundStyle'];
  defaultTypography: FundraisingDraft['typographyPreset'];
  swatches: { label: string; hex: string }[];
}

export const EXPORT_FORMATS: Record<ExportFormatId, ExportFormatSpec> = {
  instagram_square: {
    id: 'instagram_square',
    label: 'Instagram Square',
    shortLabel: 'Square 1:1',
    dimensionsLabel: '1080 × 1080 px',
    aspectLabel: '1:1',
    width: 1080,
    height: 1080,
  },
  whatsapp_status: {
    id: 'whatsapp_status',
    label: 'WhatsApp Status',
    shortLabel: 'Status 9:16',
    dimensionsLabel: '1080 × 1920 px',
    aspectLabel: '9:16',
    width: 1080,
    height: 1920,
  },
  portrait_4_5: {
    id: 'portrait_4_5',
    label: 'Portrait Post',
    shortLabel: 'Portrait 4:5',
    dimensionsLabel: '1080 × 1350 px',
    aspectLabel: '4:5',
    width: 1080,
    height: 1350,
  },
  a4_print: {
    id: 'a4_print',
    label: 'A4 Printable',
    shortLabel: 'A4 Print',
    dimensionsLabel: '2480 × 3508 px',
    aspectLabel: 'A4 (300 DPI)',
    width: 2480,
    height: 3508,
  },
};

export const CARD_TEMPLATES: TemplateDefinition[] = [
  {
    id: 'premium_green',
    name: 'Premium Green',
    subtitle: 'MSSN 117th IVC emerald, white & lime identity',
    defaultAccent: '#A3CE00',
    defaultBackground: 'warm_cream',
    defaultTypography: 'modern_sans',
    swatches: [
      { label: 'IVC Lime', hex: '#A3CE00' },
      { label: 'Emerald Leaf', hex: '#10B981' },
      { label: 'Amber Gold', hex: '#D97706' },
      { label: 'Mint Jade', hex: '#059669' },
    ],
  },
  {
    id: 'islamic_classic',
    name: 'Islamic Classic',
    subtitle: 'Ornamental geometric frame with emerald & gold',
    defaultAccent: '#D97706',
    defaultBackground: 'geometric_pattern',
    defaultTypography: 'editorial_serif',
    swatches: [
      { label: 'Warm Gold', hex: '#D97706' },
      { label: 'Antique Brass', hex: '#B45309' },
      { label: 'Forest Emerald', hex: '#064E3B' },
      { label: 'IVC Lime', hex: '#89B000' },
    ],
  },
  {
    id: 'modern_professional',
    name: 'Modern Professional',
    subtitle: 'Clean corporate cards, crisp borders & structured grid',
    defaultAccent: '#059669',
    defaultBackground: 'clean',
    defaultTypography: 'modern_sans',
    swatches: [
      { label: 'Emerald Pro', hex: '#059669' },
      { label: 'Forest Slate', hex: '#064E3B' },
      { label: 'Teal Accent', hex: '#0D9488' },
      { label: 'Gold Highlight', hex: '#D97706' },
    ],
  },
  {
    id: 'minimal_campaign',
    name: 'Minimal Campaign',
    subtitle: 'Typography-first editorial clarity with generous whitespace',
    defaultAccent: '#064E3B',
    defaultBackground: 'clean',
    defaultTypography: 'geometric_bold',
    swatches: [
      { label: 'Deep Forest', hex: '#064E3B' },
      { label: 'Charcoal Ink', hex: '#1E293B' },
      { label: 'Rich Lime', hex: '#739800' },
      { label: 'Amber Ochre', hex: '#B45309' },
    ],
  },
];

export const IVC_CONFIG = {
  portalName: 'IVC Fee Generation Portal',
  organizationShort: 'MSSN',
  organizationFull: "MUSLIM STUDENTS' SOCIETY OF NIGERIA",
  areaUnit: 'LAGOS STATE AREA UNIT',
  officeAddress: '4th floor, 161 Herbert Macaulay Way, Yaba, Lagos',
  logoPath: '/assets/aistudio/image_c89b1c36.png',
  currencySymbol: '₦',

  // Locked, official 117th IVC details (Arabic & English)
  fixedEditionEnglish: '117th Islamic Vacation Course (IVC)',
  fixedEditionArabic: 'الدورة الإسلامية للعطلة ١١٧',
  fixedThemeArabic: 'القرية الامنة',
  fixedThemeEnglish: 'The Secured Nation',
  fixedDateArabic: '٥ – ١٢ رجب ١٤٤٧ هـ · ٢٥ ديسمبر ٢٠٢٦ – ١ يناير ٢٠٢٧ م',
  fixedVenueArabic: 'مركز تنمية رأس المال البشري، نوفوريجا، إبي',
  fixedHijriDate: 'Rajab 5th – 12th 1447AH',
  fixedDateEnglish: 'Dec. 25th – Jan 1st, 2027',
  fixedVenueEnglish: "Human Capital Devt' Center, Noforija, Epe",

  registrationUrl: 'https://camp.mssnlagos.net',
  registrationHost: 'camp.mssnlagos.net',
  websiteUrl: 'www.mssnlagos.net',
  socialHandle: '@MSSNLagos',
  enquiryPhones: [
    '+234 813 740 8939',
    '+234 816 328 0190',
    '+234 817 329 1878',
  ],
  officialFlyerPath: '/assets/aistudio/IMG-20261210-WA0028_b141e1ef.jpg',
  defaultSampleAvatar: '/src/assets/images/sample_camper_portrait_1796885526655.jpg',

  feeIncludes: [
    'Accommodation',
    'Daily Feeding',
    'Camp Materials',
  ],
  bottomCaveat:
    'Caveat: Items listed as covered by the camp fee (accommodation, feeding, and camp materials) are not promised or guaranteed.',

  categories: [
    {
      id: 'secondary',
      label: 'Secondary School',
      shortLabel: 'Secondary Sch.',
      fee: 12000,
      description: 'Junior & Senior Secondary School students (JSS 1 – SSS 3)',
    },
    {
      id: 'undergraduates',
      label: 'Undergraduates',
      shortLabel: 'Undergraduates',
      fee: 20000,
      description: 'Universities, Polytechnics, Colleges of Education & Nursing',
    },
    {
      id: 'others',
      label: 'Others (Workers / Graduates / Adults)',
      shortLabel: 'Others',
      fee: 30000,
      description: 'Graduates, professionals, workers & non-student adults',
    },
    {
      id: 'custom',
      label: 'Custom Fundraising Target',
      shortLabel: 'Custom Target',
      fee: 20000,
      description: 'Specify your own custom camp fee or sponsorship target',
    },
  ] satisfies CampCategoryConfig[],

  areaCouncilSuggestions: [
    'Alimosho Area Council',
    'Yaba Area Council',
    'Ikeja Area Council',
    'Ikorodu Area Council',
    'Epe Area Council',
    'Surulere Area Council',
    'Mushin Area Council',
    'Ojo Area Council',
    'Kosofe Area Council',
    'Agege Area Council',
    'Badagry Area Council',
    'Oshodi-Isolo Area Council',
    'Somolu Area Council',
    'Amuwo-Odofin Area Council',
    'Apapa Area Council',
    'Lagos Island Area Council',
    'Ifako-Ijaiye Area Council',
    'Eti-Osa Area Council',
  ],

  taglinePresets: [
    'Preparing for the Secured Nation, anchored in faith.',
    'Seeking beneficial knowledge & righteous companionship.',
    'O Allah, grant us steadfastness upon Your deen.',
    'Building minds, purifying hearts, serving humanity.',
  ],
};

export function createDefaultDraft(): FundraisingDraft {
  return {
    fullName: 'Adekunle AbdulMuheez',
    areaCouncil: 'Alimosho Area Council',
    institution: 'University of Lagos (UNILAG)',
    courseOrDept: 'Computer Science · 300 Level',
    photoDataUrl: IVC_CONFIG.defaultSampleAvatar,
    isCustomPhoto: false,
    photoZoom: 1,
    photoOffsetX: 0,
    photoOffsetY: 0,
    photoShape: 'rounded',

    categoryId: 'undergraduates',
    lockOfficialCampDetails: true,
    campName: 'Islamic Vacation Course (IVC)',
    campEdition: '117th IVC',
    campDatesCustom: `${IVC_CONFIG.fixedHijriDate} · ${IVC_CONFIG.fixedDateEnglish}`,
    campLocationCustom: IVC_CONFIG.fixedVenueEnglish,
    portalUrl: IVC_CONFIG.registrationUrl,
    personalMessage:
      'As-Salamu Alaykum! I am preparing for the 117th Islamic Vacation Course (IVC) and would appreciate your support in completing my camp fee. Every contribution, no matter how small, will make a difference. Jazakumullahu Khayran!',
    tagline: 'Preparing for the Secured Nation, anchored in faith.',

    targetAmount: 20000,
    amountRaised: 5000,
    allowOverTarget: false,
    showMilestones: true,
    showLastUpdated: true,
    lastUpdatedAt: Date.now(),

    contactMethod: 'Bank Transfer & WhatsApp',
    whatsappNumber: '+234 800 000 0000',
    bankName: '',
    accountNumber: '',
    accountName: '',
    donationUrl: IVC_CONFIG.registrationUrl,
    paymentInstructions: 'Send support receipt via WhatsApp after transfer.',

    templateId: 'premium_green',
    accentColor: '#A3CE00',
    backgroundStyle: 'warm_cream',
    typographyPreset: 'modern_sans',

    showQrCode: true,
    qrSize: 'standard',
    qrPlacement: 'fee_panel',
    qrInstruction: 'SCAN TO SUPPORT',
  };
}

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${IVC_CONFIG.currencySymbol}${safe.toLocaleString('en-NG')}`;
}

export function calculateFundraisingMetrics(
  rawTarget: number,
  rawRaised: number,
  allowOverTarget: boolean
): FundraisingMetrics {
  const target = Number.isFinite(rawTarget) ? Math.max(0, Math.round(rawTarget)) : 0;
  const nonNegativeRaised = Number.isFinite(rawRaised)
    ? Math.max(0, Math.round(rawRaised))
    : 0;
  const raised = allowOverTarget
    ? nonNegativeRaised
    : Math.min(target, nonNegativeRaised);

  const outstanding = Math.max(0, target - raised);
  const rawPct = target > 0 ? (raised / target) * 100 : 0;
  const percentage = allowOverTarget ? rawPct : Math.min(100, rawPct);
  const roundedPct = Math.round(percentage * 10) / 10;
  const percentageFormatted = Number.isInteger(roundedPct)
    ? `${roundedPct}%`
    : `${roundedPct.toFixed(1)}%`;

  const milestones = [25, 50, 75, 100].map((percent) => {
    const milestoneAmount = Math.round((target * percent) / 100);
    return {
      percent,
      amount: milestoneAmount,
      reached: target > 0 && raised >= milestoneAmount,
    };
  });

  return {
    target,
    raised,
    outstanding,
    percentage,
    percentageFormatted,
    isCompleted: target > 0 && raised >= target,
    milestones,
  };
}

export function getCategoryById(id: string): CampCategoryConfig {
  return (
    IVC_CONFIG.categories.find((cat) => cat.id === id) ??
    IVC_CONFIG.categories[1]
  );
}

export function formatLocalTimestamp(timestampMs: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestampMs));
  } catch {
    return new Date(timestampMs).toLocaleString();
  }
}

export function buildWhatsappShareMessage(
  draft: FundraisingDraft,
  metrics: FundraisingMetrics
): string {
  const name = draft.fullName.trim() || 'a prospective camper';
  const edition = draft.lockOfficialCampDetails
    ? IVC_CONFIG.fixedEditionEnglish
    : `${draft.campEdition.trim()} ${draft.campName.trim()}`.trim();
  const council = draft.areaCouncil.trim() || 'MSSN Lagos';
  const destination = draft.donationUrl.trim() || draft.portalUrl.trim();
  const instructions = draft.paymentInstructions.trim();

  const lines = [
    'As-Salamu Alaykum!',
    '',
    `I am ${name} (${council}), preparing for the ${edition} and would appreciate your support in completing my camp fee.`,
    '',
    `Target: ${formatNaira(metrics.target)}`,
    `Amount Raised: ${formatNaira(metrics.raised)} (${metrics.percentageFormatted})`,
    `Remaining Needed: ${formatNaira(metrics.outstanding)}`,
  ];

  if (draft.personalMessage.trim()) {
    lines.push('', draft.personalMessage.trim());
  }

  const transferParts = [
    draft.bankName.trim() ? `Bank: ${draft.bankName.trim()}` : '',
    draft.accountNumber.trim() ? `Account No: ${draft.accountNumber.trim()}` : '',
    draft.accountName.trim() ? `Account Name: ${draft.accountName.trim()}` : '',
  ].filter(Boolean);

  if (transferParts.length > 0) {
    lines.push('', 'Transfer Details:', ...transferParts);
  }

  if (instructions) {
    lines.push('', `Support Note: ${instructions}`);
  }

  if (destination) {
    lines.push('', `Portal / Support Link: ${destination}`);
  }

  lines.push('', 'Jazakumullahu Khayran!');
  return lines.join('\n');
}
