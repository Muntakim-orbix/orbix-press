"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React, { createContext, useCallback, useContext, useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { AUTH_TEXT } from "@/data/authTranslations";
import {
  canOpenWorkspace,
  legacyRole,
  staffViewsFor,
  type SessionUser,
  type StaffView,
  type Workspace,
} from "@/lib/session";
import {
  Language,
  ProductCategory,
  UserRole,
  ActiveView,
  DesignTemplate,
  PressOrder,
  DesignerSubmission,
  StaffMember,
  EquipmentItem,
  InventoryItem,
  WorkCalendarEvent,
  Quotation,
  Invoice,
  OrderStage,
} from "@/types/press";
import {
  INITIAL_TEMPLATES,
  INITIAL_SAVED_DESIGNS,
  INITIAL_ORDERS,
  INITIAL_DESIGNER_SUBMISSIONS,
  INITIAL_STAFF,
  INITIAL_EQUIPMENT,
  INITIAL_INVENTORY,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_QUOTATIONS,
  INITIAL_INVOICES,
  DIMENSION_PRESETS,
} from "@/data/mockData";

interface PressContextType {
  lang: Language;
  setLang: (l: Language) => void;
  /** Legacy UI role, derived from the server session (never set on the client). */
  role: UserRole;
  /** The signed-in user from GET /api/v1/me, or null for guests. */
  session: SessionUser | null;
  sessionLoading: boolean;
  refreshSession: () => Promise<SessionUser | null>;
  signOut: () => Promise<void>;
  /** Open the sign-in dialog; after signing in, go to `then` if the user may. */
  openAuth: (mode?: "sign-in" | "sign-up", then?: Workspace) => void;
  authModalMode: "sign-in" | "sign-up";
  /** Go to a workspace, asking guests to sign in first. */
  openWorkspace: (workspace: Workspace) => void;
  staffView: StaffView;
  setStaffView: (view: StaffView) => void;
  activeView: ActiveView;
  setActiveView: (v: ActiveView) => void;
  studioProduct: ProductCategory;
  setStudioProduct: (p: ProductCategory) => void;
  studioMode: "store" | "ai" | "blank";
  setStudioMode: (m: "store" | "ai" | "blank") => void;
  activeDesign: DesignTemplate;
  setActiveDesign: React.Dispatch<React.SetStateAction<DesignTemplate>>;
  templates: DesignTemplate[];
  savedDesigns: DesignTemplate[];
  orders: PressOrder[];
  designerSubmissions: DesignerSubmission[];
  staffList: StaffMember[];
  equipmentList: EquipmentItem[];
  inventoryList: InventoryItem[];
  calendarEvents: WorkCalendarEvent[];
  quotations: Quotation[];
  invoices: Invoice[];
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  completeSignIn: (user: SessionUser | null) => void;
  customerProfile: {
    name: string;
    company: string;
    email: string;
    phone: string;
    address: string;
  };
  setCustomerProfile: React.Dispatch<
    React.SetStateAction<{
      name: string;
      company: string;
      email: string;
      phone: string;
      address: string;
    }>
  >;
  toast: string | null;
  showToast: (msg: string) => void;
  openStudioWithProduct: (
    product: ProductCategory,
    mode?: "store" | "ai" | "blank",
    template?: DesignTemplate
  ) => void;
  saveDesignToLibrary: (design: DesignTemplate) => void;
  createOrderFromDesign: (params: {
    product: ProductCategory;
    design: DesignTemplate;
    dimensionLabel: string;
    paperStock: string;
    finishing: string;
    quantity: number;
    totalRm: number;
    deliveryMethod: string;
  }) => PressOrder;
  advanceOrderStage: (orderId: string, nextStage?: OrderStage) => void;
  submitDesignForAdminReview: (
    submission: Omit<DesignerSubmission, "id" | "submissionCode" | "submittedAt" | "status">
  ) => void;
  reviewDesignerSubmission: (
    submissionId: string,
    status: "approved" | "revision_requested",
    feedback: string
  ) => void;
  toggleEquipmentStatus: (equipmentId: string) => void;
  adjustInventory: (inventoryId: string, delta: number) => void;
  addCalendarEvent: (ev: Omit<WorkCalendarEvent, "id">) => void;
  createQuotation: (
    q: Omit<Quotation, "id" | "quoteNumber" | "createdAt" | "subtotalRm" | "sstRm" | "totalRm">
  ) => void;
  convertQuoteToInvoice: (quoteId: string) => void;
  markInvoicePaid: (invoiceId: string, paymentMethod?: Invoice["paymentMethod"]) => void;
  resetDemoData: () => void;
}

const PressContext = createContext<PressContextType | undefined>(undefined);

const STAGE_ORDER: OrderStage[] = [
  "design_submitted",
  "prepress_review",
  "printing",
  "finishing",
  "quality_check",
  "out_for_delivery",
  "received",
];

export function createBlankDesign(product: ProductCategory): DesignTemplate {
  const preset =
    DIMENSION_PRESETS.find((d) => d.product === product) || DIMENSION_PRESETS[0]!;
  return {
    id: `blank-${product}-${Date.now()}`,
    product,
    nameEn: `Custom Blank ${product.toUpperCase()} Artwork`,
    nameMs: `Kanvas Kosong ${product.toUpperCase()}`,
    nameZh: `自定义空白 ${product.toUpperCase()} 画布`,
    categoryTag: "Custom Blank",
    dimensionId: preset.id,
    basePriceRm: product === "visiting-card" ? 40 : product === "banner" ? 85 : 280,
    source: "blank",
    createdAt: "2026-10-22",
    backgrounds: preset.sides.map((s, idx) => ({
      sideId: s.id,
      backgroundColor: idx === 0 ? "#ffffff" : "#f8fafc",
      accentColor: "#2563eb",
      pattern: "none",
    })),
    elements: [
      {
        id: `el-blank-${Date.now()}-1`,
        sideId: preset.sides[0]!.id,
        type: "text",
        x: 15,
        y: 35,
        width: 70,
        height: 25,
        content: "YOUR BRAND / TAJUK UTAMA / 您的品牌名称",
        subContent: "Double-click or use the right panel to customize text, dimensions & sides",
        fontSize: 16,
        fontFamily: "sans-serif",
        fontWeight: "bold",
        color: "#0f172a",
        textAlign: "center",
      },
    ],
  };
}

export const PressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Language>("en");
  const [session, setSession] = useState<SessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [authModalMode, setAuthModalMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [pendingWorkspace, setPendingWorkspace] = useState<Workspace | null>(null);
  const [staffViewState, setStaffViewState] = useState<StaffView>("admin");
  const role: UserRole = legacyRole(session);
  const [activeView, setActiveView] = useState<ActiveView>("landing");
  const [studioProduct, setStudioProduct] = useState<ProductCategory>("visiting-card");
  const [studioMode, setStudioMode] = useState<"store" | "ai" | "blank">("store");
  const [activeDesign, setActiveDesign] = useState<DesignTemplate>(INITIAL_TEMPLATES[0]!);

  const [templates] = useState<DesignTemplate[]>(INITIAL_TEMPLATES);
  const [savedDesigns, setSavedDesigns] = useState<DesignTemplate[]>(INITIAL_SAVED_DESIGNS);
  const [orders, setOrders] = useState<PressOrder[]>(INITIAL_ORDERS);
  const [designerSubmissions, setDesignerSubmissions] = useState<DesignerSubmission[]>(
    INITIAL_DESIGNER_SUBMISSIONS
  );
  const [staffList, setStaffList] = useState<StaffMember[]>(INITIAL_STAFF);
  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>(INITIAL_EQUIPMENT);
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [calendarEvents, setCalendarEvents] =
    useState<WorkCalendarEvent[]>(INITIAL_CALENDAR_EVENTS);
  const [quotations, setQuotations] = useState<Quotation[]>(INITIAL_QUOTATIONS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [customerProfile, setCustomerProfile] = useState({
    name: "Ahmad Faiz bin Razak",
    company: "Kopi Kita Roastery Sdn Bhd",
    email: "faiz@kopikita.com.my",
    phone: "+60 12-388 9420",
    address: "No. 28, Jalan Telawi 3, Bangsar, 59100 Kuala Lumpur",
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Load persisted state from localStorage if available
  useEffect(() => {
    try {
      const raw = localStorage.getItem("cetakpro_my_state_v3");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.orders) setOrders(parsed.orders);
        if (parsed.savedDesigns) setSavedDesigns(parsed.savedDesigns);
        if (parsed.designerSubmissions) setDesignerSubmissions(parsed.designerSubmissions);
        if (parsed.quotations) setQuotations(parsed.quotations);
        if (parsed.invoices) setInvoices(parsed.invoices);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "cetakpro_my_state_v3",
        JSON.stringify({
          orders,
          savedDesigns,
          designerSubmissions,
          quotations,
          invoices,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [orders, savedDesigns, designerSubmissions, quotations, invoices]);

  const refreshSession = useCallback(async (): Promise<SessionUser | null> => {
    try {
      const res = await fetch("/api/v1/me", { cache: "no-store", credentials: "same-origin" });
      const body = (await res.json()) as { user: SessionUser | null };
      setSession(body.user);
      return body.user;
    } catch {
      setSession(null);
      return null;
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  // Signed-in users see their own name and email on the (still client-side) order forms.
  useEffect(() => {
    if (session) setCustomerProfile((p) => ({ ...p, name: session.name, email: session.email }));
  }, [session]);

  const goToWorkspace = (user: SessionUser | null, workspace: Workspace) => {
    if (!canOpenWorkspace(user, workspace)) {
      showToast(AUTH_TEXT[lang].staffOnly);
      return;
    }
    if (workspace === "customer") {
      setActiveView("customer-portal");
    } else {
      setStaffViewState(workspace);
      setActiveView("staff-portal");
    }
  };

  const openAuth = (mode: "sign-in" | "sign-up" = "sign-in", then?: Workspace) => {
    setAuthModalMode(mode);
    setPendingWorkspace(then ?? null);
    setAuthModalOpen(true);
  };

  /** Called by the AuthModal once Better Auth has signed the user in. */
  const completeSignIn = (user: SessionUser | null) => {
    setAuthModalOpen(false);
    if (user) showToast(AUTH_TEXT[lang].welcome(user.name));
    if (pendingWorkspace) goToWorkspace(user, pendingWorkspace);
    setPendingWorkspace(null);
  };

  const openWorkspace = (workspace: Workspace) => {
    if (!session) openAuth("sign-in", workspace);
    else goToWorkspace(session, workspace);
  };

  const signOut = async () => {
    await authClient.signOut();
    setSession(null);
    if (activeView === "staff-portal" || activeView === "customer-portal") setActiveView("landing");
    showToast(AUTH_TEXT[lang].signedOut);
  };

  // A staff user only ever sees views their roles allow.
  const allowedViews = session ? staffViewsFor(session.roles) : [];
  const staffView: StaffView = allowedViews.includes(staffViewState) ? staffViewState : (allowedViews[0] ?? "admin");
  const setStaffView = (view: StaffView) => {
    if (allowedViews.includes(view)) setStaffViewState(view);
  };

  const openStudioWithProduct = (
    product: ProductCategory,
    mode: "store" | "ai" | "blank" = "store",
    template?: DesignTemplate
  ) => {
    setStudioProduct(product);
    setStudioMode(mode);
    if (template) {
      setActiveDesign(JSON.parse(JSON.stringify(template)));
    } else if (mode === "blank") {
      setActiveDesign(createBlankDesign(product));
    } else {
      const found =
        templates.find((t) => t.product === product) || createBlankDesign(product);
      setActiveDesign(JSON.parse(JSON.stringify(found)));
    }
    setActiveView("studio");
  };

  const saveDesignToLibrary = (design: DesignTemplate) => {
    const copy: DesignTemplate = {
      ...JSON.parse(JSON.stringify(design)),
      id: design.id.startsWith("saved-") ? design.id : `saved-${Date.now()}`,
      createdAt: "2026-10-22 14:15",
      createdBy: role === "design" ? "Jason Tan (Designer)" : customerProfile.name,
    };
    setSavedDesigns((prev) => {
      const exists = prev.some((d) => d.id === copy.id);
      if (exists) {
        return prev.map((d) => (d.id === copy.id ? copy : d));
      }
      return [copy, ...prev];
    });
    showToast(`Saved "${copy.nameEn}" to your Design Library!`);
  };

  const createOrderFromDesign: PressContextType["createOrderFromDesign"] = ({
    product,
    design,
    dimensionLabel,
    paperStock,
    finishing,
    quantity,
    totalRm,
    deliveryMethod,
  }) => {
    const orderNum = `CP-MY-2026-${Math.floor(8860 + Math.random() * 120)}`;
    const newOrder: PressOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: orderNum,
      customerName: customerProfile.name,
      customerCompany: customerProfile.company,
      customerEmail: customerProfile.email,
      customerPhone: customerProfile.phone,
      product,
      designId: design.id,
      designName: design.nameEn,
      dimensionLabel,
      paperStock,
      finishing,
      quantity,
      totalRm,
      createdAt: "2026-10-22 14:20",
      estimatedDelivery: "2026-10-25 17:00",
      deliveryMethod,
      trackingCode: `TRK-MY-${Math.floor(100000 + Math.random() * 899999)}`,
      assignedMachine:
        product === "banner"
          ? "Roland TrueVIS VG3-640"
          : quantity >= 1000
          ? "Heidelberg Speedmaster XL 75-4"
          : "HP Indigo 7K Digital Press",
      assignedDesigner: "Jason Tan",
      currentStage: "design_submitted",
      designReviewStatus: "pending_admin",
      timeline: [
        {
          stage: "design_submitted",
          titleEn: "Design Submitted & Preflight Checked",
          titleMs: "Rekaan Dihantar & Semakan Pra-Cetak",
          titleZh: "设计稿已提交并通过预检",
          description: `Submitted "${design.nameEn}" (${dimensionLabel}) for ${quantity} pcs.`,
          timestamp: "22 Oct 2026, 02:20 PM",
          completed: true,
          current: true,
          actor: customerProfile.name,
        },
        {
          stage: "prepress_review",
          titleEn: "Pre-Press DTP & Admin Review",
          titleMs: "Semakan Pra-Cetak & Kelulusan Admin",
          titleZh: "印前分色与主管审核",
          description: "Queued for CMYK separation and bleed verification.",
          timestamp: "Pending",
          completed: false,
        },
        {
          stage: "printing",
          titleEn: "Offset / Digital Press Printing",
          titleMs: "Cetakan Mesin Offset / Digital",
          titleZh: "上机印刷生产",
          description: `Assigned to ${
            product === "banner" ? "Roland TrueVIS VG3" : "HP Indigo / Heidelberg Press"
          }.`,
          timestamp: "Pending",
          completed: false,
        },
        {
          stage: "finishing",
          titleEn: "Lamination, Spot UV & Die-Cutting",
          titleMs: "Kemasan Laminasi & Pemotongan",
          titleZh: "覆膜、后道工艺与精准裁切",
          description: finishing,
          timestamp: "Pending",
          completed: false,
        },
        {
          stage: "quality_check",
          titleEn: "ISO Quality Check & Packaging",
          titleMs: "Kawalan Kualiti & Bungkusan",
          titleZh: "成品品检与打包",
          description: "Batch color density and trim inspection.",
          timestamp: "Pending",
          completed: false,
        },
        {
          stage: "out_for_delivery",
          titleEn: "Dispatched for Delivery",
          titleMs: "Dalam Penghantaran",
          titleZh: "物流派送出库",
          description: deliveryMethod,
          timestamp: "Pending",
          completed: false,
        },
        {
          stage: "received",
          titleEn: "Order Received by Customer",
          titleMs: "Pesanan Diterima",
          titleZh: "客户已签收",
          description: "Final delivery confirmation.",
          timestamp: "Pending",
          completed: false,
        },
      ],
    };

    setOrders((prev) => [newOrder, ...prev]);

    // Also generate a corresponding invoice in Accounts
    const subtotal = Number((totalRm / 1.06).toFixed(2));
    const sst = Number((totalRm - subtotal).toFixed(2));
    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-MY-2026-${Math.floor(1910 + Math.random() * 80)}`,
      orderNumber: orderNum,
      clientName: customerProfile.name,
      clientCompany: customerProfile.company,
      issuedDate: "2026-10-22",
      dueDate: "2026-10-29",
      subtotalRm: subtotal,
      sstRm: sst,
      totalRm: Number(totalRm.toFixed(2)),
      status: "Pending",
    };
    setInvoices((prev) => [newInvoice, ...prev]);

    showToast(`Order ${orderNum} submitted! Track its live timeline in My Orders.`);
    return newOrder;
  };

  const advanceOrderStage = (orderId: string, explicitStage?: OrderStage) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const currIdx = STAGE_ORDER.indexOf(ord.currentStage);
        const targetIdx = explicitStage
          ? STAGE_ORDER.indexOf(explicitStage)
          : Math.min(currIdx + 1, STAGE_ORDER.length - 1);
        const nextStage = STAGE_ORDER[targetIdx]!;

        const updatedTimeline = ord.timeline.map((ev, idx) => {
          if (idx < targetIdx) {
            return {
              ...ev,
              completed: true,
              current: false,
              timestamp: ev.timestamp === "Pending" ? "22 Oct 2026, 02:35 PM" : ev.timestamp,
            };
          }
          if (idx === targetIdx) {
            return {
              ...ev,
              completed: nextStage === "received",
              current: true,
              timestamp: "22 Oct 2026, 02:35 PM (Updated)",
            };
          }
          return { ...ev, completed: false, current: false };
        });

        showToast(`Order ${ord.orderNumber} moved to stage: ${nextStage.replace(/_/g, " ").toUpperCase()}`);
        return {
          ...ord,
          currentStage: nextStage,
          designReviewStatus: targetIdx >= 1 ? "approved" : ord.designReviewStatus,
          timeline: updatedTimeline,
        };
      })
    );
  };

  const submitDesignForAdminReview: PressContextType["submitDesignForAdminReview"] = (sub) => {
    const code = `DTP-2026-${Math.floor(92 + Math.random() * 90)}`;
    const newSub: DesignerSubmission = {
      ...sub,
      id: `sub-${Date.now()}`,
      submissionCode: code,
      submittedAt: "2026-10-22 14:30",
      status: "pending_review",
    };
    setDesignerSubmissions((prev) => [newSub, ...prev]);
    showToast(`Submitted ${code} ("${sub.title}") to Admin for review!`);
  };

  const reviewDesignerSubmission: PressContextType["reviewDesignerSubmission"] = (
    submissionId,
    status,
    feedback
  ) => {
    setDesignerSubmissions((prev) =>
      prev.map((s) => {
        if (s.id !== submissionId) return s;
        if (s.orderNumber) {
          setOrders((ords) =>
            ords.map((o) =>
              o.orderNumber === s.orderNumber
                ? {
                    ...o,
                    designReviewStatus:
                      status === "approved" ? "approved" : "revision_needed",
                  }
                : o
            )
          );
        }
        return { ...s, status, adminFeedback: feedback };
      })
    );
    showToast(
      `Design submission ${status === "approved" ? "APPROVED for press" : "marked for REVISION"}.`
    );
  };

  const toggleEquipmentStatus = (equipmentId: string) => {
    const cycle: EquipmentItem["status"][] = ["Running", "Idle", "Maintenance"];
    setEquipmentList((prev) =>
      prev.map((eq) => {
        if (eq.id !== equipmentId) return eq;
        const nextStatus = cycle[(cycle.indexOf(eq.status) + 1) % cycle.length]!;
        return {
          ...eq,
          status: nextStatus,
          utilization: nextStatus === "Running" ? 85 : nextStatus === "Idle" ? 30 : 0,
        };
      })
    );
    showToast("Updated printing machine status.");
  };

  const adjustInventory = (inventoryId: string, delta: number) => {
    setInventoryList((prev) =>
      prev.map((item) =>
        item.id === inventoryId
          ? { ...item, stockQty: Math.max(0, item.stockQty + delta) }
          : item
      )
    );
    showToast("Inventory stock updated.");
  };

  const addCalendarEvent = (ev: Omit<WorkCalendarEvent, "id">) => {
    setCalendarEvents((prev) => [{ ...ev, id: `cal-ev-${Date.now()}` }, ...prev]);
    showToast(`Added "${ev.title}" to Press Work Calendar.`);
  };

  const createQuotation: PressContextType["createQuotation"] = (q) => {
    const subtotal = q.items.reduce((acc, item) => acc + item.qty * item.unitPriceRm, 0);
    const sst = Number((subtotal * 0.06).toFixed(2));
    const total = Number((subtotal + sst).toFixed(2));
    const quoteNumber = `QT-MY-2026-${Math.floor(412 + Math.random() * 80)}`;
    const newQuote: Quotation = {
      ...q,
      id: `qt-${Date.now()}`,
      quoteNumber,
      createdAt: "2026-10-22",
      subtotalRm: Number(subtotal.toFixed(2)),
      sstRm: sst,
      totalRm: total,
    };
    setQuotations((prev) => [newQuote, ...prev]);
    showToast(`Created & sent Quotation ${quoteNumber} (RM ${total.toFixed(2)} incl. 6% SST)`);
  };

  const convertQuoteToInvoice = (quoteId: string) => {
    const target = quotations.find((q) => q.id === quoteId);
    if (!target) return;
    setQuotations((prev) =>
      prev.map((q) => (q.id === quoteId ? { ...q, status: "Converted" } : q))
    );
    const invNum = `INV-MY-2026-${Math.floor(1915 + Math.random() * 80)}`;
    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNum,
      orderNumber: `CP-MY-2026-${Math.floor(8860 + Math.random() * 90)}`,
      quoteNumber: target.quoteNumber,
      clientName: target.clientName,
      clientCompany: target.clientCompany,
      issuedDate: "2026-10-22",
      dueDate: "2026-11-05",
      subtotalRm: target.subtotalRm,
      sstRm: target.sstRm,
      totalRm: target.totalRm,
      status: "Pending",
    };
    setInvoices((prev) => [newInv, ...prev]);
    showToast(`Converted Quotation ${target.quoteNumber} into Tax Invoice ${invNum}!`);
  };

  const markInvoicePaid = (
    invoiceId: string,
    paymentMethod: Invoice["paymentMethod"] = "FPX Corporate"
  ) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: "Paid", paymentMethod } : inv
      )
    );
    showToast(`Invoice marked as PAID via ${paymentMethod}! Sales figures updated.`);
  };

  const resetDemoData = () => {
    localStorage.removeItem("cetakpro_my_state_v3");
    setOrders(INITIAL_ORDERS);
    setSavedDesigns(INITIAL_SAVED_DESIGNS);
    setDesignerSubmissions(INITIAL_DESIGNER_SUBMISSIONS);
    setStaffList(INITIAL_STAFF);
    setEquipmentList(INITIAL_EQUIPMENT);
    setInventoryList(INITIAL_INVENTORY);
    setCalendarEvents(INITIAL_CALENDAR_EVENTS);
    setQuotations(INITIAL_QUOTATIONS);
    setInvoices(INITIAL_INVOICES);
    showToast("Demo data reset to initial Malaysian Press dataset.");
  };

  return (
    <PressContext.Provider
      value={{
        lang,
        setLang,
        role,
        session,
        sessionLoading,
        refreshSession,
        signOut,
        openAuth,
        authModalMode,
        openWorkspace,
        completeSignIn,
        staffView,
        setStaffView,
        activeView,
        setActiveView,
        studioProduct,
        setStudioProduct,
        studioMode,
        setStudioMode,
        activeDesign,
        setActiveDesign,
        templates,
        savedDesigns,
        orders,
        designerSubmissions,
        staffList,
        equipmentList,
        inventoryList,
        calendarEvents,
        quotations,
        invoices,
        authModalOpen,
        setAuthModalOpen,
        customerProfile,
        setCustomerProfile,
        toast,
        showToast,
        openStudioWithProduct,
        saveDesignToLibrary,
        createOrderFromDesign,
        advanceOrderStage,
        submitDesignForAdminReview,
        reviewDesignerSubmission,
        toggleEquipmentStatus,
        adjustInventory,
        addCalendarEvent,
        createQuotation,
        convertQuoteToInvoice,
        markInvoicePaid,
        resetDemoData,
      }}
    >
      {children}
    </PressContext.Provider>
  );
};

export const usePress = () => {
  const ctx = useContext(PressContext);
  if (!ctx) throw new Error("usePress must be used within PressProvider");
  return ctx;
};
