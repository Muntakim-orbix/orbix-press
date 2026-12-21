"use client";

import React, { useState } from "react";
import { usePress } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import { staffViewsFor } from "@/lib/session";
import { OrderStage, ProductCategory, WorkCalendarEvent } from "@/types/press";
import {
  ShieldCheck,
  Palette,
  Calculator,
  PackageCheck,
  Users,
  Calendar,
  Cpu,
  Boxes,
  CheckCircle2,
  XCircle,
  Send,
  Plus,
  FileText,
  Receipt,
  TrendingUp,
  AlertTriangle,
  Printer,
  Sparkles,
  ArrowUpRight,
  RefreshCw,
  Search,
  QrCode,
  X,
} from "lucide-react";

const ALL_STAGES: { id: OrderStage; label: string }[] = [
  { id: "design_submitted", label: "1. Design Submitted" },
  { id: "prepress_review", label: "2. Pre-Press & Review" },
  { id: "printing", label: "3. Printing (Offset/Digital)" },
  { id: "finishing", label: "4. Finishing & Cutting" },
  { id: "quality_check", label: "5. QC & Packaging" },
  { id: "out_for_delivery", label: "6. Out for Delivery" },
  { id: "received", label: "7. Received" },
];

export const StaffPortal: React.FC = () => {
  const {
    lang,
    session,
    staffView,
    setStaffView,
    orders,
    designerSubmissions,
    staffList,
    equipmentList,
    inventoryList,
    calendarEvents,
    quotations,
    invoices,
    advanceOrderStage,
    submitDesignForAdminReview,
    reviewDesignerSubmission,
    toggleEquipmentStatus,
    adjustInventory,
    addCalendarEvent,
    createQuotation,
    convertQuoteToInvoice,
    markInvoicePaid,
    openStudioWithProduct,
  } = usePress();

  const t = TRANSLATIONS[lang];

  // The view comes from the session: a staff user sees only the views their roles allow.
  const activeStaffRole = staffView;
  const allowedViews = session ? staffViewsFor(session.roles) : [];

  // Admin Sub-Tab & Search Filter
  const [adminTab, setAdminTab] = useState<
    "orders" | "reviews" | "staff" | "calendar" | "equipment" | "inventory"
  >("orders");
  const [adminOrderQuery, setAdminOrderQuery] = useState("");
  const [customReviewNotes, setCustomReviewNotes] = useState<
    Record<string, string>
  >({});

  // Designer Sub-Tab & Form
  const [designTab, setDesignTab] = useState<
    "queue" | "composer" | "submissions"
  >("queue");
  const [dtpTitle, setDtpTitle] = useState(
    "Selangor Halal Expo 2026 — A4 Tri-Fold Directory & Booth Map"
  );
  const [dtpClient, setDtpClient] = useState(
    "Selangor Halal Food Expo Secretariat"
  );
  const [dtpOrderNum, setDtpOrderNum] = useState(
    orders[0]?.orderNumber || "CP-MY-2026-8841"
  );
  const [dtpProduct, setDtpProduct] = useState<ProductCategory>("brochure");
  const [dtpDim, setDtpDim] = useState(
    "297mm × 210mm (3mm Bleed + Crop Marks)"
  );
  const [dtpNotes, setDtpNotes] = useState(
    "Converted all Pantone spot colors to CMYK ISO Coated v2, verified 300 DPI images and 3mm bleed on outside & inside panels."
  );
  const [dtpCmykChecked, setDtpCmykChecked] = useState(true);
  const [dtpBleedChecked, setDtpBleedChecked] = useState(true);

  // Calendar Event Form (Admin)
  const [calTitle, setCalTitle] = useState("");
  const [calDate, setCalDate] = useState("2026-10-23");
  const [calSlot, setCalSlot] = useState("10:00 AM - 01:00 PM");
  const [calCategory, setCalCategory] =
    useState<WorkCalendarEvent["category"]>("Offset Run");
  const [calAssignee, setCalAssignee] = useState(
    "Rizal Hakim (Heidelberg XL 75)"
  );

  // Accounts Sub-Tab & New Quotation Form
  const [accountsTab, setAccountsTab] = useState<
    "overview" | "quotations" | "invoices"
  >("overview");
  const [qtClientName, setQtClientName] = useState("Datuk Seri Azman Hashim");
  const [qtCompany, setQtCompany] = useState("KLCC Property Holdings Bhd");
  const [qtEmail, setQtEmail] = useState("procurement@klccproperty.com.my");
  const [qtDesc, setQtDesc] = useState(
    "2027 Executive Desk Calendar (260gsm Matte Art Card + Gold Stamping)"
  );
  const [qtProduct, setQtProduct] = useState<ProductCategory>("calendar");
  const [qtQty, setQtQty] = useState(1500);
  const [qtUnitPrice, setQtUnitPrice] = useState(3.4);
  const [selectedInvoicePreviewId, setSelectedInvoicePreviewId] = useState<
    string | null
  >(null);

  // Financial Calculations for Accounts Role
  const paidInvoices = invoices.filter((i) => i.status === "Paid");
  const pendingInvoices = invoices.filter((i) => i.status !== "Paid");
  const currentMonthSalesRm = paidInvoices.reduce(
    (acc, i) => acc + i.totalRm,
    0
  );
  const historicalYtdBaseRm = 148500.0; // Jan-Sep 2026 Press Revenue in MYR
  const totalAnnualSalesRm = historicalYtdBaseRm + currentMonthSalesRm;
  const outstandingReceivablesRm = pendingInvoices.reduce(
    (acc, i) => acc + i.totalRm,
    0
  );
  const totalSstCollectedRm = paidInvoices.reduce((acc, i) => acc + i.sstRm, 0);

  const pendingReviewCount = designerSubmissions.filter(
    (s) => s.status === "pending_review"
  ).length;

  const filteredAdminOrders = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(adminOrderQuery.toLowerCase()) ||
      o.customerCompany.toLowerCase().includes(adminOrderQuery.toLowerCase()) ||
      o.designName.toLowerCase().includes(adminOrderQuery.toLowerCase())
  );

  const handleDesignerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitDesignForAdminReview({
      orderNumber: dtpOrderNum,
      title: dtpTitle,
      clientName: dtpClient,
      product: dtpProduct,
      dimensionLabel: dtpDim,
      designerName: "Jason Tan Kah Wai",
      cmykVerified: dtpCmykChecked,
      bleedVerified: dtpBleedChecked,
      dpiResolution: 300,
      notes: dtpNotes,
    });
    setDesignTab("submissions");
  };

  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    createQuotation({
      clientName: qtClientName,
      clientCompany: qtCompany,
      clientEmail: qtEmail,
      validUntil: "2026-11-10",
      items: [
        {
          description: qtDesc,
          product: qtProduct,
          qty: qtQty,
          unitPriceRm: qtUnitPrice,
        },
      ],
      status: "Sent",
    });
  };

  const previewInvoice = invoices.find(
    (i) => i.id === selectedInvoicePreviewId
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <header className="pt-4 sm:pt-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-slate-500">
            Shah Alam & KL Press Hub · Internal
          </p>
          <h1 className="text-[32px] sm:text-[40px] leading-[1.1] font-semibold tracking-tighter text-slate-900">
            {t.staff.portalTitle}
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Staff role"
          className="flex lg:inline-flex w-full lg:w-auto self-start lg:self-auto p-1 rounded-full bg-slate-900/[0.06] gap-0.5"
        >
          {(
            [
              { id: "admin", label: "Operations", icon: <ShieldCheck className="w-4 h-4" />, badge: pendingReviewCount },
              { id: "design", label: "Pre-Press", icon: <Palette className="w-4 h-4" />, badge: 0 },
              { id: "accounts", label: "Accounts", icon: <Calculator className="w-4 h-4" />, badge: 0 },
            ] as const
          )
            .filter((r) => allowedViews.includes(r.id))
            .map((r) => {
            const active = activeStaffRole === r.id;
            return (
              <button
                key={r.id}
                role="tab"
                aria-selected={active}
                onClick={() => setStaffView(r.id)}
                className={`flex-1 lg:flex-none justify-center inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
                  active ? "bg-elevated text-slate-900 shadow-apple-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className={active ? "text-blue-600" : "text-slate-400"}>{r.icon}</span>
                {r.label}
                {r.badge > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[11px] font-semibold tabular-nums inline-flex items-center justify-center">
                    {r.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* =====================================================================
          ROLE 1: ADMIN PORTAL (All Orders, Design Reviews, Staffs, Work Calendar, Equipment, Inventory)
         ===================================================================== */}
      {activeStaffRole === "admin" && (
        <div className="space-y-6">
          {/* Admin Bento KPI Navigation Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                id: "orders",
                label: t.staff.adminOrders,
                val: `${orders.length} Active`,
                icon: <PackageCheck className="w-4 h-4 text-blue-600" />,
              },
              {
                id: "reviews",
                label: t.staff.adminReviews,
                val: `${pendingReviewCount} Pending`,
                icon: <CheckCircle2 className="w-4 h-4 text-amber-600" />,
              },
              {
                id: "staff",
                label: t.staff.adminStaff,
                val: `${staffList.length} Staffs`,
                icon: <Users className="w-4 h-4 text-indigo-600" />,
              },
              {
                id: "calendar",
                label: t.staff.adminCalendar,
                val: `${calendarEvents.length} Runs`,
                icon: <Calendar className="w-4 h-4 text-emerald-600" />,
              },
              {
                id: "equipment",
                label: t.staff.adminEquipment,
                val: `${
                  equipmentList.filter((e) => e.status === "Running").length
                }/${equipmentList.length} Live`,
                icon: <Cpu className="w-4 h-4 text-purple-600" />,
              },
              {
                id: "inventory",
                label: t.staff.adminInventory,
                val: `${
                  inventoryList.filter((i) => i.stockQty <= i.reorderLevel)
                    .length
                } Low Stock`,
                icon: <Boxes className="w-4 h-4 text-rose-600" />,
              },
            ].map((item) => {
              const isSelected = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setAdminTab(item.id as typeof adminTab)}
                  aria-pressed={isSelected}
                  className={`press p-4 rounded-2xl text-left bg-white transition-shadow ${
                    isSelected
                      ? "ring-2 ring-blue-600 shadow-apple-md"
                      : "shadow-apple-sm hover:shadow-apple-md"
                  }`}
                >
                  <div className="w-8 h-8 rounded-[10px] bg-slate-50 flex items-center justify-center">
                    {item.icon}
                  </div>
                  <p className="mt-3 text-[17px] font-semibold tracking-tight text-slate-900 tabular-nums">
                    {item.val}
                  </p>
                  <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-1">
                    {item.label}
                  </p>
                </button>
              );
            })}
          </div>

          {/* ADMIN SUB-VIEW 1: ALL ORDERS & STAGE CONTROL */}
          {adminTab === "orders" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                    All Customer Orders & Production Pipeline Control
                  </h2>
                  <p className="text-xs text-slate-500">
                    Change any order&apos;s stage below to immediately update
                    the Customer&apos;s live order tracking timeline.
                  </p>
                </div>

                {/* Search Orders Input */}
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter orders or client..."
                    value={adminOrderQuery}
                    onChange={(e) => setAdminOrderQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3">Order #</th>
                      <th className="py-3 px-3">Client & Company</th>
                      <th className="py-3 px-3">Product & Specs</th>
                      <th className="py-3 px-3">Assigned Machine</th>
                      <th className="py-3 px-3">Amount (RM)</th>
                      <th className="py-3 px-3">Design Approval</th>
                      <th className="py-3 px-3">Pipeline Stage Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {filteredAdminOrders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-12 text-center">
                          <Search className="w-7 h-7 mx-auto text-slate-300" />
                          <p className="mt-3 text-[15px] font-semibold text-slate-900">No orders match this filter</p>
                          <p className="mt-1 text-[13px] text-slate-500">Search by order number, client or company.</p>
                        </td>
                      </tr>
                    )}
                    {filteredAdminOrders.map((ord) => (
                      <tr
                        key={ord.id}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                          {ord.orderNumber}
                          <span className="block text-[11px] font-normal text-slate-400">
                            {ord.createdAt}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-bold text-slate-900 block">
                            {ord.customerCompany}
                          </span>
                          <span className="text-slate-500">
                            {ord.customerName}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-bold text-slate-900 block">
                            {ord.designName}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            {ord.quantity} pcs • {ord.paperStock}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 font-medium">
                          {ord.assignedMachine}
                        </td>
                        <td className="py-3.5 px-3 font-extrabold text-emerald-700 tabular-nums">
                          RM {ord.totalRm.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase ${
                              ord.designReviewStatus === "approved"
                                ? "bg-emerald-100 text-emerald-800"
                                : ord.designReviewStatus === "pending_admin"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {ord.designReviewStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={ord.currentStage}
                              onChange={(e) =>
                                advanceOrderStage(
                                  ord.id,
                                  e.target.value as OrderStage
                                )
                              }
                              className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800"
                            >
                              {ALL_STAGES.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => advanceOrderStage(ord.id)}
                              title="Advance to next stage"
                              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition shadow-xs"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADMIN SUB-VIEW 2: DESIGNER SUBMISSIONS FOR ADMIN REVIEW */}
          {adminTab === "reviews" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Designer Artwork Submissions Awaiting Admin Review
                </h2>
                <p className="text-xs text-slate-500">
                  Review pre-press files submitted by the Design team, verify
                  CMYK & bleed checks, add optional notes, and approve for CTP
                  plate making.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {designerSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-3xl border border-slate-200/90 p-5 space-y-3.5 bg-slate-50/60 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-slate-50 tabular-nums">
                          {sub.submissionCode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase ${
                            sub.status === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : sub.status === "pending_review"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {sub.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      <h3 className="text-sm font-extrabold text-slate-900">
                        {sub.title}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Client: <strong>{sub.clientName}</strong> • Designer:{" "}
                        <strong>{sub.designerName}</strong>
                      </p>

                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 font-semibold">
                          Dim: {sub.dimensionLabel}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                          CMYK {sub.dpiResolution} DPI
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg font-semibold ${
                            sub.bleedVerified
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-rose-50 text-rose-800 border border-rose-200"
                          }`}
                        >
                          {sub.bleedVerified
                            ? "3mm Bleed Verified"
                            : "Bleed Warning"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 bg-white p-3 rounded-2xl border border-slate-200/80">
                        {sub.notes}
                      </p>

                      {sub.adminFeedback && (
                        <p className="text-xs text-blue-900 bg-blue-50 p-3 rounded-2xl border border-blue-200">
                          <strong>Admin Note:</strong> {sub.adminFeedback}
                        </p>
                      )}

                      {/* Optional Admin Feedback Input */}
                      <div>
                        <input
                          type="text"
                          placeholder="Add optional Admin review note before decision..."
                          value={customReviewNotes[sub.id] || ""}
                          onChange={(e) =>
                            setCustomReviewNotes((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-200/80">
                      <button
                        onClick={() =>
                          reviewDesignerSubmission(
                            sub.id,
                            "approved",
                            customReviewNotes[sub.id]?.trim() ||
                              "Approved by Admin Nurul Huda — Release to CTP & Press Floor."
                          )
                        }
                        className="press flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-medium transition shadow-xs"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve for Press</span>
                      </button>

                      <button
                        onClick={() =>
                          reviewDesignerSubmission(
                            sub.id,
                            "revision_requested",
                            customReviewNotes[sub.id]?.trim() ||
                              "Please check safe margin alignment and re-submit."
                          )
                        }
                        className="press flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[13px] font-medium transition"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Request Revision</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN SUB-VIEW 3: STAFF DIRECTORY & SHIFTS */}
          {adminTab === "staff" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Press Staff Directory, Roles & Active Shifts ({staffList.length}
                )
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {staffList.map((st) => (
                  <div
                    key={st.id}
                    className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 space-y-2.5 hover:bg-white transition"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold uppercase bg-blue-100 text-blue-800">
                          {st.role}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                          {st.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {st.department}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        ● {st.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-0.5 pt-2 border-t border-slate-200/80">
                      <p>
                        Shift: <strong>{st.shift}</strong>
                      </p>
                      <p>
                        Active Jobs Assigned:{" "}
                        <strong className="tabular-nums">
                          {st.activeJobsCount}
                        </strong>
                      </p>
                      <p className="text-slate-500">
                        {st.email} • {st.phone}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN SUB-VIEW 4: WORK CALENDAR */}
          {adminTab === "calendar" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Press Floor Work Calendar & Production Schedule
                </h2>
                <div className="space-y-3">
                  {calendarEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-4 rounded-2xl border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-100 text-indigo-800">
                            {ev.category}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-500 tabular-nums">
                            {ev.date} • {ev.timeSlot}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-900">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Assigned: <strong>{ev.assignedTo}</strong>
                          {ev.orderNumber ? ` • Order #${ev.orderNumber}` : ""}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full whitespace-nowrap text-[11px] font-bold uppercase shrink-0 ${
                          ev.priority === "Urgent"
                            ? "bg-rose-100 text-rose-800"
                            : ev.priority === "High"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {ev.priority} Priority
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Schedule Slot Form */}
              <div className="lg:col-span-4 bg-white rounded-[22px] p-5 shadow-apple-sm space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900">
                  + Schedule New Press Run / Task
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!calTitle) return;
                    addCalendarEvent({
                      title: calTitle,
                      date: calDate,
                      timeSlot: calSlot,
                      category: calCategory,
                      assignedTo: calAssignee,
                      priority: "High",
                    });
                    setCalTitle("");
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label htmlFor="cal-title" className="font-bold text-slate-700 block mb-1">
                      Task / Press Run Title
                    </label>
                    <input
                      id="cal-title"
                      type="text"
                      required
                      placeholder="e.g., Roland Banner Batch Print (20 pcs)"
                      value={calTitle}
                      onChange={(e) => setCalTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="cal-date" className="font-bold text-slate-700 block mb-1">
                        Date
                      </label>
                      <input
                        id="cal-date"
                        type="date"
                        value={calDate}
                        onChange={(e) => setCalDate(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2"
                      />
                    </div>
                    <div>
                      <label htmlFor="cal-category" className="font-bold text-slate-700 block mb-1">
                        Category
                      </label>
                      <select
                        id="cal-category"
                        value={calCategory}
                        onChange={(e) =>
                          setCalCategory(
                            e.target.value as WorkCalendarEvent["category"]
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 px-2 py-2 bg-white"
                      >
                        <option>Offset Run</option>
                        <option>Digital Print</option>
                        <option>Design Deadline</option>
                        <option>Maintenance</option>
                        <option>Client Delivery</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cal-slot" className="font-bold text-slate-700 block mb-1">
                      Time Slot
                    </label>
                    <input
                      id="cal-slot"
                      type="text"
                      value={calSlot}
                      onChange={(e) => setCalSlot(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="cal-assignee" className="font-bold text-slate-700 block mb-1">
                      Assigned Operator / Machine
                    </label>
                    <input
                      id="cal-assignee"
                      type="text"
                      value={calAssignee}
                      onChange={(e) => setCalAssignee(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <button
                    type="submit"
                    className="press w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-bold transition shadow-xs"
                  >
                    Add to Work Calendar
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ADMIN SUB-VIEW 5: EQUIPMENTS & PRESS MACHINES */}
          {adminTab === "equipment" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Printing Press Equipment & Finishing Machines
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time telemetry and status control for Offset, Digital,
                  Large-Format, and Finishing lines.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {equipmentList.map((eq) => (
                  <div
                    key={eq.id}
                    className="p-5 rounded-3xl border border-slate-200/90 space-y-3.5 bg-slate-50/50 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                            {eq.type}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900 mt-1">
                            {eq.name}
                          </h3>
                          <p className="text-xs text-slate-500">{eq.model}</p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${
                            eq.status === "Running"
                              ? "bg-emerald-100 text-emerald-800"
                              : eq.status === "Idle"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          ● {eq.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 bg-white p-3 rounded-2xl border border-slate-200/80">
                        <strong>Current Queue:</strong> {eq.currentJobOrder}
                      </p>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-bold text-slate-600 tabular-nums">
                          <span>Load Utilization ({eq.speedRating})</span>
                          <span>{eq.utilization}%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${eq.utilization}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${
                              eq.status === "Running"
                                ? "bg-emerald-600"
                                : eq.status === "Idle"
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/80 text-xs">
                      <span className="text-slate-400 tabular-nums">
                        Next Service: {eq.nextMaintenanceDate}
                      </span>
                      <button
                        onClick={() => toggleEquipmentStatus(eq.id)}
                        className="press px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-50 font-bold transition shadow-xs"
                      >
                        Cycle Status (Run / Idle / Maint)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN SUB-VIEW 6: INVENTORY & STOCK CONTROL */}
          {adminTab === "inventory" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Paper Stock, CMYK Ink, Banner Media & Bindery Inventory
                </h2>
                <p className="text-xs text-slate-500">
                  Monitor raw materials and restock low-inventory items
                  directly.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3">SKU</th>
                      <th className="py-3 px-3">Material Name</th>
                      <th className="py-3 px-3">Category</th>
                      <th className="py-3 px-3">Current Stock</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Supplier (MY)</th>
                      <th className="py-3 px-3 text-right">Stock Adjustment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {inventoryList.map((inv) => {
                      const isLow = inv.stockQty <= inv.reorderLevel;
                      const step = inv.unit === "sheets" ? 1000 : 5;
                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-slate-50/80 transition"
                        >
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-800 tabular-nums">
                            {inv.sku}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900">
                            {inv.name}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600">
                            {inv.category}
                          </td>
                          <td className="py-3.5 px-3 font-mono font-extrabold text-slate-900 tabular-nums">
                            {inv.stockQty.toLocaleString()} {inv.unit}
                          </td>
                          <td className="py-3.5 px-3">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                                <AlertTriangle className="w-3 h-3" />
                                Low Stock (Reorder &lt; {inv.reorderLevel})
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                Optimal
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500">
                            {inv.supplier}
                          </td>
                          <td className="py-3.5 px-3 text-right space-x-1.5">
                            <button
                              onClick={() => adjustInventory(inv.id, -step)}
                              className="press px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold tabular-nums transition"
                            >
                              -{step}
                            </button>
                            <button
                              onClick={() => adjustInventory(inv.id, step)}
                              className="press px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold tabular-nums transition shadow-xs"
                            >
                              + Restock {step}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          ROLE 2: DESIGN ROLE (Designer Workspace — Create Designs & Send to Admin for Review)
         ===================================================================== */}
      {activeStaffRole === "design" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-[22px] shadow-apple-sm">
            <div className="inline-flex flex-wrap gap-0.5 bg-slate-900/[0.06] p-1 rounded-full w-fit max-w-full">
              {[
                { id: "queue", label: t.staff.designQueue },
                { id: "composer", label: t.staff.designComposer },
                {
                  id: "submissions",
                  label: `${t.staff.designSubmittedList} (${designerSubmissions.length})`,
                },
              ].map((tb) => (
                <button
                  key={tb.id}
                  onClick={() => setDesignTab(tb.id as typeof designTab)}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-all duration-300 ease-spring ${
                    designTab === tb.id
                      ? "bg-elevated text-slate-900 shadow-apple-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => openStudioWithProduct("visiting-card", "store")}
              className="press inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-50 text-[13px] font-medium transition shadow-apple-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Open Full Interactive Canvas Studio →</span>
            </button>
          </div>

          {designTab === "queue" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Active Customer Artwork Queue & Pre-Press DTP Assignments
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-5 rounded-3xl border border-slate-200/90 space-y-3 flex flex-col justify-between bg-slate-50/40 hover:bg-white transition"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-extrabold text-purple-700 tabular-nums">
                          {ord.orderNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase bg-slate-100 text-slate-700">
                          {ord.product}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {ord.designName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {ord.customerCompany} • {ord.dimensionLabel}
                      </p>
                      <p className="text-xs text-slate-600">
                        Stock: {ord.paperStock} | Finishing: {ord.finishing}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-200/70">
                      <button
                        onClick={() =>
                          openStudioWithProduct(ord.product, "store")
                        }
                        className="press flex-1 py-2 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-[13px] font-medium transition"
                      >
                        Edit in Canvas Studio
                      </button>
                      <button
                        onClick={() => {
                          setDtpOrderNum(ord.orderNumber);
                          setDtpTitle(
                            `${ord.designName} — Final CMYK Plate Ready`
                          );
                          setDtpClient(ord.customerCompany);
                          setDtpProduct(ord.product);
                          setDtpDim(ord.dimensionLabel);
                          setDesignTab("composer");
                        }}
                        className="press flex-1 py-2 px-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium transition shadow-xs"
                      >
                        Prepare Admin Review →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {designTab === "composer" && (
            <div className="bg-white rounded-[22px] p-6 sm:p-8 shadow-apple-sm max-w-2xl mx-auto space-y-5">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  PRE-PRESS DTP SIGN-OFF WORKFLOW
                </span>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
                  Submit Completed Design to Admin for Review
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Once submitted, this design immediately appears in the Admin
                  Role&apos;s Review Approvals queue.
                </p>
              </div>

              <form
                onSubmit={handleDesignerSubmit}
                className="space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dtp-order-number" className="font-bold text-slate-700 block mb-1">
                      Linked Order Number
                    </label>
                    <input
                      id="dtp-order-number"
                      type="text"
                      value={dtpOrderNum}
                      onChange={(e) => setDtpOrderNum(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="dtp-product" className="font-bold text-slate-700 block mb-1">
                      Product Category
                    </label>
                    <select
                      id="dtp-product"
                      value={dtpProduct}
                      onChange={(e) =>
                        setDtpProduct(e.target.value as ProductCategory)
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 bg-white font-semibold"
                    >
                      <option value="visiting-card">Visiting Card</option>
                      <option value="brochure">Company Brochure</option>
                      <option value="calendar">2027 Calendar</option>
                      <option value="banner">Large Format Banner</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="dtp-title" className="font-bold text-slate-700 block mb-1">
                    Artwork Submission Title
                  </label>
                  <input
                    id="dtp-title"
                    type="text"
                    required
                    value={dtpTitle}
                    onChange={(e) => setDtpTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="dtp-client" className="font-bold text-slate-700 block mb-1">
                      Client / Company Name
                    </label>
                    <input
                      id="dtp-client"
                      type="text"
                      required
                      value={dtpClient}
                      onChange={(e) => setDtpClient(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="dtp-dimensions" className="font-bold text-slate-700 block mb-1">
                      Trim & Bleed Dimensions
                    </label>
                    <input
                      id="dtp-dimensions"
                      type="text"
                      required
                      value={dtpDim}
                      onChange={(e) => setDtpDim(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                </div>

                {/* Interactive Pre-Press Preflight Checkboxes */}
                <div className="bg-purple-50/60 border border-purple-200/80 rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="flex items-center gap-2 font-bold text-purple-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dtpCmykChecked}
                      onChange={(e) => setDtpCmykChecked(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span>CMYK 300 DPI Color Verified</span>
                  </label>
                  <label className="flex items-center gap-2 font-bold text-purple-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dtpBleedChecked}
                      onChange={(e) => setDtpBleedChecked(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span>3mm Bleed & Crop Marks Ready</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="dtp-notes" className="font-bold text-slate-700 block mb-1">
                    Pre-Press & Color Separation Notes for Admin
                  </label>
                  <textarea
                    id="dtp-notes"
                    rows={3}
                    value={dtpNotes}
                    onChange={(e) => setDtpNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>

                <button
                  type="submit"
                  className="press w-full py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-apple-md transition"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Design to Admin for Review</span>
                </button>
              </form>
            </div>
          )}

          {designTab === "submissions" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Submitted Designs & Admin Review Status
              </h2>
              <div className="space-y-3">
                {designerSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-2xl border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                          {sub.submissionCode}
                        </span>
                        <span className="text-xs text-slate-500 tabular-nums">
                          {sub.submittedAt} • {sub.dimensionLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {sub.title}
                      </h3>
                      <p className="text-xs text-slate-600">{sub.notes}</p>
                      {sub.adminFeedback && (
                        <p className="text-xs font-semibold text-blue-700">
                          Admin Feedback: {sub.adminFeedback}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shrink-0 ${
                        sub.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : sub.status === "pending_review"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {sub.status.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          ROLE 3: ACCOUNTS ROLE (Quotations, Tax Invoices, Current Sales & Total Sales in MYR)
         ===================================================================== */}
      {activeStaffRole === "accounts" && (
        <div className="space-y-6">
          {/* Financial KPI Bento Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                {t.staff.currentMonthSales}
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </span>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                RM{" "}
                {currentMonthSalesRm.toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold tabular-nums">
                {paidInvoices.length} Paid Invoices in Oct 2026
              </p>
            </div>

            <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                {t.staff.totalAnnualSales}
                <ArrowUpRight className="w-4 h-4 text-blue-600" />
              </span>
              <p className="text-2xl font-extrabold text-blue-700 tabular-nums">
                RM{" "}
                {totalAnnualSalesRm.toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-[11px] text-slate-500">
                FY 2026 Cumulative Press Revenue
              </p>
            </div>

            <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                {t.staff.outstandingReceivables}
                <Receipt className="w-4 h-4 text-amber-600" />
              </span>
              <p className="text-2xl font-extrabold text-amber-600 tabular-nums">
                RM{" "}
                {outstandingReceivablesRm.toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {pendingInvoices.length} Pending / Overdue Invoices
              </p>
            </div>

            <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                {t.staff.sstCollected}
                <FileText className="w-4 h-4 text-purple-600" />
              </span>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">
                RM{" "}
                {totalSstCollectedRm.toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="text-[11px] text-slate-500 font-mono">
                RMCD SST Reg: W10-2608-32000188
              </p>
            </div>
          </div>

          {/* Accounts Sub-Navigation */}
          <div className="inline-flex flex-wrap gap-0.5 bg-slate-900/[0.06] p-1 rounded-full w-fit max-w-full">
            {[
              { id: "overview", label: t.staff.accountsOverview },
              {
                id: "quotations",
                label: `${t.staff.accountsQuotations} (${quotations.length})`,
              },
              {
                id: "invoices",
                label: `${t.staff.accountsInvoices} (${invoices.length})`,
              },
            ].map((tb) => (
              <button
                key={tb.id}
                onClick={() => setAccountsTab(tb.id as typeof accountsTab)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-all duration-300 ease-spring ${
                  accountsTab === tb.id
                    ? "bg-elevated text-slate-900 shadow-apple-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {/* ACCOUNTS SUB-VIEW 1: FINANCIAL OVERVIEW & REVENUE BREAKDOWN */}
          {accountsTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
                <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                  2026 Revenue Breakdown by Product Line (MYR)
                </h3>
                <div className="space-y-3.5 text-xs">
                  {[
                    {
                      name: "Corporate Brochures & Catalogs (Offset)",
                      amount: "RM 64,200.00",
                      pct: 42,
                      color: "bg-blue-600",
                    },
                    {
                      name: "2027 Desk & Wall Calendars",
                      amount: "RM 45,800.00",
                      pct: 30,
                      color: "bg-emerald-600",
                    },
                    {
                      name: "Visiting Cards (Spot UV & Luxury Foil)",
                      amount: "RM 24,500.00",
                      pct: 16,
                      color: "bg-amber-500",
                    },
                    {
                      name: "Outdoor Banners & Roll-Up Buntings",
                      amount: "RM 15,823.20",
                      pct: 12,
                      color: "bg-rose-600",
                    },
                  ].map((row, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between font-bold text-slate-800 tabular-nums">
                        <span>{row.name}</span>
                        <span>
                          {row.amount} ({row.pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${row.pct}%` }}
                          className={`h-full ${row.color} rounded-full`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                    Quick Financial Actions
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Issue SST-compliant quotations and invoices or record
                    incoming FPX / DuitNow corporate payments.
                  </p>
                </div>
                <div className="space-y-2.5">
                  <button
                    onClick={() => setAccountsTab("quotations")}
                    className="press w-full py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-between transition shadow-apple-sm"
                  >
                    <span>+ Create & Send New Quotation (RM)</span>
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setAccountsTab("invoices")}
                    className="press w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-between transition shadow-apple-sm"
                  >
                    <span>Manage Tax Invoices & Record Payments</span>
                    <Receipt className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ACCOUNTS SUB-VIEW 2: QUOTATIONS MANAGER */}
          {accountsTab === "quotations" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
                <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                  Sent & Active Client Quotations
                </h3>
                <div className="space-y-3">
                  {quotations.map((qt) => (
                    <div
                      key={qt.id}
                      className="p-4 rounded-2xl border border-slate-200/90 space-y-2.5 bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                          {qt.quoteNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase bg-blue-100 text-blue-800">
                          {qt.status}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {qt.clientCompany} ({qt.clientName})
                        </p>
                        <p className="text-xs text-slate-500">
                          {qt.items
                            .map((i) => `${i.qty}× ${i.description}`)
                            .join(" + ")}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs tabular-nums">
                        <div>
                          <span className="text-slate-500">
                            Subtotal: RM {qt.subtotalRm.toFixed(2)} + 6% SST: RM{" "}
                            {qt.sstRm.toFixed(2)} ={" "}
                          </span>
                          <strong className="text-slate-900 font-extrabold">
                            RM {qt.totalRm.toFixed(2)}
                          </strong>
                        </div>
                        {qt.status !== "Converted" && (
                          <button
                            onClick={() => {
                              convertQuoteToInvoice(qt.id);
                              setAccountsTab("invoices");
                            }}
                            className="press px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs"
                          >
                            Convert to Invoice →
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Create & Send New Quotation Form */}
              <div className="lg:col-span-5 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
                <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                  + Issue New Corporate Quotation (MYR)
                </h3>
                <form
                  onSubmit={handleCreateQuotation}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label htmlFor="qt-company" className="font-bold text-slate-700 block mb-1">
                      Client Company Name
                    </label>
                    <input
                      id="qt-company"
                      type="text"
                      required
                      value={qtCompany}
                      onChange={(e) => setQtCompany(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="qt-contact" className="font-bold text-slate-700 block mb-1">
                        Contact Person
                      </label>
                      <input
                        id="qt-contact"
                        type="text"
                        required
                        value={qtClientName}
                        onChange={(e) => setQtClientName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label htmlFor="qt-email" className="font-bold text-slate-700 block mb-1">
                        Client Email
                      </label>
                      <input
                        id="qt-email"
                        type="email"
                        required
                        value={qtEmail}
                        onChange={(e) => setQtEmail(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="qt-specification" className="font-bold text-slate-700 block mb-1">
                      Item Specification
                    </label>
                    <input
                      id="qt-specification"
                      type="text"
                      required
                      value={qtDesc}
                      onChange={(e) => setQtDesc(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label htmlFor="qt-product" className="font-bold text-slate-700 block mb-1">
                        Product
                      </label>
                      <select
                        id="qt-product"
                        value={qtProduct}
                        onChange={(e) =>
                          setQtProduct(e.target.value as ProductCategory)
                        }
                        className="w-full rounded-xl border border-slate-300 px-2 py-2 bg-white"
                      >
                        <option value="visiting-card">Visiting Card</option>
                        <option value="brochure">Brochure</option>
                        <option value="calendar">Calendar</option>
                        <option value="banner">Banner</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="qt-quantity" className="font-bold text-slate-700 block mb-1">
                        Quantity
                      </label>
                      <input
                        id="qt-quantity"
                        type="number"
                        value={qtQty}
                        onChange={(e) =>
                          setQtQty(Number(e.target.value) || 100)
                        }
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="qt-unit-price" className="font-bold text-slate-700 block mb-1">
                        Unit (RM)
                      </label>
                      <input
                        id="qt-unit-price"
                        type="number"
                        step="0.05"
                        value={qtUnitPrice}
                        onChange={(e) =>
                          setQtUnitPrice(Number(e.target.value) || 1.0)
                        }
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex justify-between items-center tabular-nums">
                    <span className="font-bold text-amber-900">
                      Total incl. 6% SST:
                    </span>
                    <span className="text-base font-extrabold text-amber-900">
                      RM {(qtQty * qtUnitPrice * 1.06).toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="press w-full py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-50 font-bold transition shadow-xs"
                  >
                    Generate & Send Quotation to Client
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ACCOUNTS SUB-VIEW 3: TAX INVOICES & BILLING */}
          {accountsTab === "invoices" && (
            <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                    Malaysian Tax Invoices & Payment Collection
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click &ldquo;Mark Paid&rdquo; on any Pending/Overdue invoice
                    to update Current Month & Total Annual Sales immediately.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-3">Invoice #</th>
                      <th className="py-3 px-3">Order #</th>
                      <th className="py-3 px-3">Client Company</th>
                      <th className="py-3 px-3">Issued / Due</th>
                      <th className="py-3 px-3">Subtotal</th>
                      <th className="py-3 px-3">6% SST</th>
                      <th className="py-3 px-3">Total (RM)</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {invoices.map((inv) => (
                      <tr
                        key={inv.id}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-slate-600 tabular-nums">
                          {inv.orderNumber}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-bold text-slate-900 block">
                            {inv.clientCompany}
                          </span>
                          <span className="text-slate-500">
                            {inv.clientName}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-500 tabular-nums">
                          {inv.issuedDate} / {inv.dueDate}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums">
                          RM {inv.subtotalRm.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums">
                          RM {inv.sstRm.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-extrabold text-slate-900 tabular-nums">
                          RM {inv.totalRm.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase ${
                              inv.status === "Paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : inv.status === "Pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {inv.status}
                            {inv.paymentMethod ? ` (${inv.paymentMethod})` : ""}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right space-x-1.5">
                          <button
                            onClick={() => setSelectedInvoicePreviewId(inv.id)}
                            className="press px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                          >
                            View Invoice
                          </button>
                          {inv.status !== "Paid" && (
                            <button
                              onClick={() =>
                                markInvoicePaid(inv.id, "FPX Corporate")
                              }
                              className="press px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs"
                            >
                              Mark Paid (FPX)
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Printable Malaysian Tax Invoice Preview Modal */}
              {previewInvoice && (
                <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
                  <div className="bg-white rounded-[22px] max-w-xl w-full p-6 sm:p-8 border border-slate-200 shadow-apple-xl space-y-5 text-xs">
                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Printer className="w-5 h-5 text-blue-600" />
                          <h3 className="text-base font-extrabold text-slate-900">
                            CETAKPRO MALAYSIA SDN BHD (1190822-K)
                          </h3>
                        </div>
                        <p className="text-slate-500 mt-0.5">
                          Lot 14, Jalan Perusahaan 2, Seksyen 15, 40200 Shah
                          Alam, Selangor
                        </p>
                        <p className="text-slate-500 font-mono text-[11px]">
                          RMCD SST Reg No: W10-2608-32000188
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold text-blue-600 block">
                          TAX INVOICE / INVOIS CUKAI
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {previewInvoice.invoiceNumber}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-slate-400 block">
                          Billed To:
                        </span>
                        <p className="font-extrabold text-slate-900">
                          {previewInvoice.clientCompany}
                        </p>
                        <p className="text-slate-600">
                          Attn: {previewInvoice.clientName}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p>
                          Issued: <strong>{previewInvoice.issuedDate}</strong>
                        </p>
                        <p>
                          Due Date: <strong>{previewInvoice.dueDate}</strong>
                        </p>
                        <p>
                          Order Ref:{" "}
                          <strong>{previewInvoice.orderNumber}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-b border-slate-200 py-3.5 space-y-2 tabular-nums">
                      <div className="flex justify-between">
                        <span>
                          Commercial Print Production (
                          {previewInvoice.orderNumber})
                        </span>
                        <span className="font-mono font-bold">
                          RM {previewInvoice.subtotalRm.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Malaysia Service & Sales Tax (SST 6%)</span>
                        <span className="font-mono">
                          RM {previewInvoice.sstRm.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                        <span>Total Amount Payable (MYR)</span>
                        <span>RM {previewInvoice.totalRm.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5 text-slate-500">
                        <div className="p-1.5 rounded-lg bg-slate-100 border border-slate-200">
                          <QrCode className="w-6 h-6 text-slate-800" />
                        </div>
                        <span>
                          Maybank Islamic Bhd: <strong>5621-0688-9921</strong>{" "}
                          (DuitNow QR / FPX Corporate)
                        </span>
                      </div>
                      <button
                        onClick={() => setSelectedInvoicePreviewId(null)}
                        className="press inline-flex items-center gap-1 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-50 font-bold shrink-0 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Close</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
