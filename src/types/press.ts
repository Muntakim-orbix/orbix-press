export type Language = "en" | "ms" | "zh";

export type ProductCategory = "visiting-card" | "brochure" | "calendar" | "banner";

export type UserRole = "guest" | "customer" | "admin" | "design" | "accounts";

export type ActiveView = "landing" | "studio" | "customer-portal" | "staff-portal";

export type OrderStage =
  | "design_submitted"
  | "prepress_review"
  | "printing"
  | "finishing"
  | "quality_check"
  | "out_for_delivery"
  | "received";

export interface DimensionPreset {
  id: string;
  product: ProductCategory;
  name: string;
  widthMm: number;
  heightMm: number;
  displayLabel: string;
  aspectRatio: number; // width / height for canvas rendering
  bleedMm: number;
  sides: {
    id: string;
    labelEn: string;
    labelMs: string;
    labelZh: string;
  }[];
}

export type CanvasElementType =
  | "text"
  | "badge"
  | "shape"
  | "qr"
  | "divider"
  | "calendar-grid"
  | "contact-block"
  | "image";

export type CalendarVariant = "month" | "three-month" | "year";

export interface CanvasElement {
  id: string;
  sideId: string;
  type: CanvasElementType;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  width: number; // percentage 5..100
  height: number; // percentage 5..100
  content: string;
  subContent?: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: "light" | "normal" | "medium" | "semibold" | "bold" | "extrabold";
  color: string;
  /** Secondary line styling — defaults to fontSize − 4 in the same colour */
  subFontSize?: number;
  subColor?: string;
  /** Tracking in em, e.g. 0.2 for spaced-out caps labels */
  letterSpacing?: number;
  lineHeight?: number;
  /** Any CSS background: a hex colour or a gradient */
  backgroundColor?: string;
  /** type "image": photo URL and how it fills the frame */
  imageSrc?: string;
  imageFit?: "cover" | "contain";
  imagePosition?: string;
  /** type "calendar-grid": 0-based month, year and layout */
  calendarMonth?: number;
  calendarYear?: number;
  calendarVariant?: CalendarVariant;
  /** Highlight colour for Sundays & holidays on calendar grids */
  accentColor?: string;
  borderColor?: string;
  borderRadius?: number;
  textAlign?: "left" | "center" | "right";
  rotation?: number;
  opacity?: number;
}

export type SidePatternType =
  | "none"
  | "batik-corner"
  | "geometric-grid"
  | "diagonal-gold"
  | "corporate-wave"
  | "festive-arch"
  | "peranakan-tile"
  | "luxury-frame"
  | "skyline-glow";

export type SideGraphicType =
  | "none"
  | "coffee-crest"
  | "klcc-skyline"
  | "medical-cross"
  | "property-monogram"
  | "peranakan-floral"
  | "legal-scales"
  | "promo-burst"
  | "ketupat-festive"
  | "tech-cube";

export interface SideBackground {
  sideId: string;
  backgroundColor: string;
  accentColor: string;
  secondaryColor?: string;
  pattern: SidePatternType;
  graphic?: SideGraphicType;
}

export interface DesignTemplate {
  id: string;
  product: ProductCategory;
  nameEn: string;
  nameMs: string;
  nameZh: string;
  categoryTag: string;
  finishBadge?: string;
  dimensionId: string;
  basePriceRm: number;
  popular?: boolean;
  source: "store" | "ai" | "blank" | "custom";
  aiPromptUsed?: string;
  createdAt?: string;
  createdBy?: string;
  backgrounds: SideBackground[];
  elements: CanvasElement[];
}

export interface OrderTimelineEvent {
  stage: OrderStage;
  titleEn: string;
  titleMs: string;
  titleZh: string;
  description: string;
  timestamp: string;
  completed: boolean;
  current?: boolean;
  actor?: string;
}

export interface PressOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerCompany: string;
  customerEmail: string;
  customerPhone: string;
  product: ProductCategory;
  designId: string;
  designName: string;
  dimensionLabel: string;
  paperStock: string;
  finishing: string;
  quantity: number;
  totalRm: number;
  createdAt: string;
  estimatedDelivery: string;
  deliveryMethod: string;
  trackingCode?: string;
  assignedMachine?: string;
  assignedDesigner?: string;
  currentStage: OrderStage;
  designReviewStatus: "approved" | "pending_admin" | "revision_needed";
  timeline: OrderTimelineEvent[];
}

export interface DesignerSubmission {
  id: string;
  submissionCode: string;
  orderNumber?: string;
  title: string;
  clientName: string;
  product: ProductCategory;
  dimensionLabel: string;
  designerName: string;
  submittedAt: string;
  cmykVerified: boolean;
  bleedVerified: boolean;
  dpiResolution: number;
  notes: string;
  status: "pending_review" | "approved" | "revision_requested";
  adminFeedback?: string;
  designSnapshot?: DesignTemplate;
}

export interface StaffMember {
  id: string;
  name: string;
  role: "Admin" | "Design" | "Accounts" | "Press Operator" | "Finishing";
  department: string;
  email: string;
  phone: string;
  shift: "Morning (8AM-5PM)" | "Evening (2PM-11PM)" | "Night Press";
  status: "Active" | "On Press" | "In Review" | "Off Duty";
  activeJobsCount: number;
}

export interface EquipmentItem {
  id: string;
  name: string;
  type: "Offset Press" | "Digital Press" | "Large Format" | "Cutting & Finishing" | "Lamination & UV";
  model: string;
  status: "Running" | "Idle" | "Maintenance";
  utilization: number;
  currentJobOrder?: string;
  speedRating: string;
  lastServiceDate: string;
  nextMaintenanceDate: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: "Paper Stock" | "Ink & Toner" | "Banner Media" | "Finishing & Binding";
  stockQty: number;
  unit: string;
  reorderLevel: number;
  unitCostRm: number;
  supplier: string;
}

export interface WorkCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  category: "Offset Run" | "Digital Print" | "Design Deadline" | "Maintenance" | "Client Delivery";
  assignedTo: string;
  orderNumber?: string;
  priority: "High" | "Normal" | "Urgent";
}

export interface QuotationItem {
  description: string;
  product: ProductCategory;
  qty: number;
  unitPriceRm: number;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  createdAt: string;
  validUntil: string;
  items: QuotationItem[];
  subtotalRm: number;
  sstRm: number; // 6% Malaysian SST
  totalRm: number;
  status: "Draft" | "Sent" | "Accepted" | "Converted";
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderNumber: string;
  quoteNumber?: string;
  clientName: string;
  clientCompany: string;
  issuedDate: string;
  dueDate: string;
  subtotalRm: number;
  sstRm: number;
  totalRm: number;
  status: "Paid" | "Pending" | "Overdue";
  paymentMethod?: "FPX Corporate" | "DuitNow QR" | "Maybank2u Biz" | "Bank Transfer";
}
