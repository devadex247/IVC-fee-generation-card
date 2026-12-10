export type TemplateId =
  | 'islamic_classic'
  | 'modern_professional'
  | 'premium_green'
  | 'minimal_campaign';

export type BackgroundStyle =
  | 'clean'
  | 'warm_cream'
  | 'geometric_pattern'
  | 'deep_emerald';

export type TypographyPreset =
  | 'modern_sans'
  | 'editorial_serif'
  | 'geometric_bold';

export type PhotoShape = 'circle' | 'rounded';

export type QrSizePreset = 'compact' | 'standard' | 'large';

export type QrPlacementPreset = 'fee_panel' | 'footer_right' | 'profile_side';

export type ExportFormatId =
  | 'instagram_square'
  | 'whatsapp_status'
  | 'portrait_4_5'
  | 'a4_print';

export type ContactMethod =
  | 'WhatsApp'
  | 'Phone Call'
  | 'Bank Transfer & WhatsApp'
  | 'Official Portal';

export interface ExportFormatSpec {
  id: ExportFormatId;
  label: string;
  shortLabel: string;
  dimensionsLabel: string;
  aspectLabel: string;
  width: number;
  height: number;
}

export interface FundraisingMilestone {
  percent: number;
  amount: number;
  reached: boolean;
}

export interface FundraisingMetrics {
  target: number;
  raised: number;
  outstanding: number;
  percentage: number;
  percentageFormatted: string;
  isCompleted: boolean;
  milestones: FundraisingMilestone[];
}

export interface FundraisingDraft {
  // Personal Information
  fullName: string;
  areaCouncil: string;
  institution: string;
  courseOrDept: string;
  photoDataUrl: string;
  isCustomPhoto: boolean;
  photoZoom: number;
  photoOffsetX: number;
  photoOffsetY: number;
  photoShape: PhotoShape;

  // Campaign Details
  categoryId: string;
  lockOfficialCampDetails: boolean;
  campName: string;
  campEdition: string;
  campDatesCustom: string;
  campLocationCustom: string;
  portalUrl: string;
  personalMessage: string;
  tagline: string;

  // Fundraising Settings
  targetAmount: number;
  amountRaised: number;
  allowOverTarget: boolean;
  showMilestones: boolean;
  showLastUpdated: boolean;
  lastUpdatedAt: number;

  // Support Information
  contactMethod: ContactMethod;
  whatsappNumber: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  donationUrl: string;
  paymentInstructions: string;

  // Design Customization
  templateId: TemplateId;
  accentColor: string;
  backgroundStyle: BackgroundStyle;
  typographyPreset: TypographyPreset;

  // QR Code Settings
  showQrCode: boolean;
  qrSize: QrSizePreset;
  qrPlacement: QrPlacementPreset;
  qrInstruction: string;
}
