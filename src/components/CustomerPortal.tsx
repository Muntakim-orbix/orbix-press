"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React, { useState } from "react";
import { usePress } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import {
  DIMENSION_PRESETS,
  PAPER_STOCK_OPTIONS,
  FINISHING_OPTIONS,
} from "@/data/mockData";
import { DesignTemplate } from "@/types/press";
import {
  PackageCheck,
  Clock,
  Truck,
  Sparkles,
  RefreshCw,
  Edit3,
  PlusCircle,
  Printer,
  MapPin,
  FileText,
  ArrowRight,
  UserCheck,
  Search,
  Layers,
} from "lucide-react";
import { ArtworkThumbnail } from "./ArtworkThumbnail";

const SHORT_STAGE_LABELS = [
  "Submitted",
  "Pre-Press",
  "Printing",
  "Finishing",
  "QC Check",
  "Delivery",
  "Received",
];

export const CustomerPortal: React.FC = () => {
  const {
    lang,
    role,
    setRole,
    orders,
    savedDesigns,
    templates,
    customerProfile,
    openStudioWithProduct,
    createOrderFromDesign,
    advanceOrderStage,
  } = usePress();

  const t = TRANSLATIONS[lang];

  const [activeTab, setActiveTab] = useState<
    "timeline" | "previous" | "designs" | "new-order"
  >("timeline");
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    orders[0]?.id || ""
  );
  const [orderSearchQuery, setOrderSearchQuery] = useState<string>("");

  // State for "Create New Order with Design" tab
  const allAvailableDesigns: DesignTemplate[] = [
    ...savedDesigns,
    ...templates.filter((tp) => !savedDesigns.some((s) => s.id === tp.id)),
  ];
  const [selectedDesignId, setSelectedDesignId] = useState<string>(
    allAvailableDesigns[0]?.id || ""
  );
  const chosenDesign =
    allAvailableDesigns.find((d) => d.id === selectedDesignId) ||
    allAvailableDesigns[0];

  const chosenProduct = chosenDesign?.product || "visiting-card";
  const stockList = PAPER_STOCK_OPTIONS[chosenProduct];
  const finishList = FINISHING_OPTIONS[chosenProduct];

  const [newOrderStockIdx, setNewOrderStockIdx] = useState(0);
  const [newOrderFinish, setNewOrderFinish] = useState(finishList[0]);
  const [newOrderQty, setNewOrderQty] = useState(500);
  const [newOrderDelivery, setNewOrderDelivery] = useState(
    "Lalamove Same-Day Express (Klang Valley)"
  );

  const filteredOrders = orders.filter(
    (o) =>
      o.orderNumber.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      o.designName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      o.product.toLowerCase().includes(orderSearchQuery.toLowerCase())
  );

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || orders[0];

  const handleQuickOrderWithDesign = (design: DesignTemplate) => {
    setSelectedDesignId(design.id);
    setNewOrderStockIdx(0);
    setNewOrderFinish(FINISHING_OPTIONS[design.product][0]);
    setNewOrderQty(design.product === "banner" ? 4 : 500);
    setActiveTab("new-order");
  };

  // Live price calculation for New Order Tab
  const calcNewOrderMultiplier = stockList[newOrderStockIdx]?.multiplier || 1;
  const calcNewOrderFactor =
    chosenProduct === "banner"
      ? newOrderQty
      : Math.max(1, newOrderQty / 100);
  const calcNewOrderSubtotalRm = Number(
    (
      (chosenDesign?.basePriceRm || 50) *
      calcNewOrderMultiplier *
      calcNewOrderFactor *
      0.65
    ).toFixed(2)
  );
  const calcNewOrderSstRm = Number((calcNewOrderSubtotalRm * 0.06).toFixed(2));
  const calcNewOrderTotalRm = Number(
    (calcNewOrderSubtotalRm + calcNewOrderSstRm).toFixed(2)
  );

  const handleCreateOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenDesign) return;
    const preset =
      DIMENSION_PRESETS.find((d) => d.id === chosenDesign.dimensionId) ||
      DIMENSION_PRESETS[0]!;

    const created = createOrderFromDesign({
      product: chosenDesign.product,
      design: chosenDesign,
      dimensionLabel: preset.displayLabel,
      paperStock: stockList[newOrderStockIdx]?.label || stockList[0]!.label,
      finishing: newOrderFinish!,
      quantity: newOrderQty,
      totalRm: calcNewOrderTotalRm,
      deliveryMethod: newOrderDelivery,
    });
    setSelectedOrderId(created.id);
    setActiveTab("timeline");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Guest Login Banner if currently in Guest role */}
      {role === "guest" && (
        <div className="theme-fixed bg-slate-950 text-white rounded-[22px] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-apple-lg">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              CUSTOMER ACCOUNT ACCESS
            </span>
            <h2 className="text-base sm:text-lg font-extrabold">
              You are viewing in Guest Mode — Sign in with 1 click to manage
              your Kopi Kita Sdn Bhd account
            </h2>
          </div>
          <button
            onClick={() => setRole("customer")}
            className="press px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-black font-semibold text-xs sm:text-sm shrink-0 transition shadow-sm"
          >
            One-Click Customer Login →
          </button>
        </div>
      )}

      {/* Header */}
      <header className="pt-4 sm:pt-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500">
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <UserCheck className="w-4 h-4" />
                {customerProfile.company}
              </span>
              <span className="hidden sm:inline text-slate-300">·</span>
              <span>{customerProfile.email}</span>
            </div>
            <h1 className="text-[32px] sm:text-[40px] leading-[1.1] font-semibold tracking-tighter text-slate-900">
              {t.customer.portalTitle}
            </h1>
            <p className="text-[15px] sm:text-[17px] text-slate-500 max-w-2xl">
              {t.customer.portalSubtitle}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Customer portal sections"
          className="no-scrollbar overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          <div className="inline-flex p-1 rounded-full bg-slate-900/[0.06] gap-0.5">
            {[
            {
              id: "timeline",
              label: t.customer.tabTimeline,
              icon: <Clock className="w-3.5 h-3.5" />,
              badge: orders.length,
            },
            {
              id: "previous",
              label: t.customer.tabPreviousOrders,
              icon: <PackageCheck className="w-3.5 h-3.5" />,
            },
            {
              id: "designs",
              label: t.customer.tabMyDesigns,
              icon: <Sparkles className="w-3.5 h-3.5" />,
              badge: savedDesigns.length,
            },
            {
              id: "new-order",
              label: t.customer.tabNewOrder,
              icon: <PlusCircle className="w-3.5 h-3.5" />,
            },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
                    isActive
                      ? "bg-elevated text-slate-900 shadow-apple-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className={isActive ? "text-blue-600" : "text-slate-400"}>{tab.icon}</span>
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold tabular-nums inline-flex items-center justify-center bg-slate-900/[0.07] text-slate-600">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* TAB 1: LIVE ORDER TIMELINE & PRODUCTION TRACKING */}
      {activeTab === "timeline" && selectedOrder && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Selector of Submitted Orders with Instant Search */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Submitted Print Jobs ({filteredOrders.length})
              </h3>
            </div>

            {/* Search Filter Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search order # or artwork..."
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-2xl bg-white text-xs font-medium text-slate-800 shadow-apple-sm"
              />
            </div>

            <div className="space-y-2.5">
              {filteredOrders.length === 0 && (
                <div className="rounded-2xl bg-white shadow-apple-sm px-6 py-10 text-center">
                  <Search className="w-7 h-7 mx-auto text-slate-300" />
                  <p className="mt-3 text-[15px] font-semibold text-slate-900">No matching orders</p>
                  <p className="mt-1 text-[13px] text-slate-500">
                    Try an order number like CP-MY-2026-8841 or a product name.
                  </p>
                  <button
                    onClick={() => setOrderSearchQuery("")}
                    className="press mt-4 text-[13px] text-blue-600 hover:underline underline-offset-4"
                  >
                    Clear search
                  </button>
                </div>
              )}
              {filteredOrders.map((ord) => {
                const isSelected = ord.id === selectedOrder.id;
                const completedCount = ord.timeline.filter(
                  (e) => e.completed
                ).length;
                const progressPct = Math.round(
                  (completedCount / ord.timeline.length) * 100
                );

                return (
                  <button
                    key={ord.id}
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all space-y-2.5 ${
                      isSelected
                        ? "bg-white border-transparent ring-2 ring-blue-600 shadow-apple-md"
                        : "bg-white border-transparent shadow-apple-sm hover:shadow-apple-md"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase ${
                          ord.currentStage === "received"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ord.currentStage.replace(/_/g, " ")}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900 line-clamp-1">
                        {ord.designName}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        {ord.quantity} pcs • RM {ord.totalRm.toFixed(2)}
                      </p>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-500 tabular-nums">
                        <span>Pipeline Completion</span>
                        <span>{progressPct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${Math.max(15, progressPct)}%` }}
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Detailed 7-Stage Production & Delivery Timeline */}
          <div className="lg:col-span-8 bg-white rounded-[22px] p-6 shadow-apple-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-slate-50 tabular-nums">
                    {selectedOrder.orderNumber}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/80 uppercase">
                    {selectedOrder.product}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      selectedOrder.designReviewStatus === "approved"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        : "bg-amber-50 text-amber-800 border border-amber-200/80"
                    }`}
                  >
                    Admin Review:{" "}
                    {selectedOrder.designReviewStatus
                      .replace(/_/g, " ")
                      .toUpperCase()}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 pt-1">
                  {selectedOrder.designName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedOrder.dimensionLabel} • {selectedOrder.paperStock} •{" "}
                  {selectedOrder.finishing}
                </p>
              </div>

              {/* Action Buttons: Open Artwork in Studio + Simulate Next Stage */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    const matchedDesign = allAvailableDesigns.find(
                      (d) => d.id === selectedOrder.designId
                    );
                    openStudioWithProduct(
                      selectedOrder.product,
                      "store",
                      matchedDesign
                    );
                  }}
                  className="press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Inspect Artwork</span>
                </button>

                {selectedOrder.currentStage !== "received" && (
                  <button
                    onClick={() => advanceOrderStage(selectedOrder.id)}
                    className="press inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-[13px] font-medium shadow-apple-sm transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Simulate Next Press Stage →</span>
                  </button>
                )}
              </div>
            </div>

            {/* Horizontal 7-Step Visual Pipeline Bar (Apple / Google Package Tracker UX) */}
            <div className="bg-slate-50/90 rounded-2xl p-4 border border-slate-200/70">
              <div className="grid grid-cols-7 gap-1">
                {selectedOrder.timeline.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center text-center"
                  >
                    <div className="w-full flex items-center">
                      <div
                        className={`flex-1 h-1 ${
                          idx === 0
                            ? "bg-transparent"
                            : step.completed || step.current
                            ? "bg-emerald-500"
                            : "bg-slate-200"
                        }`}
                      />
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-all ${
                          step.completed
                            ? "bg-emerald-600 text-white shadow-xs"
                            : step.current
                            ? "bg-amber-400 text-black ring-4 ring-amber-400/25 font-extrabold"
                            : "bg-white border border-slate-300 text-slate-400"
                        }`}
                      >
                        {step.completed ? "✓" : idx + 1}
                      </div>
                      <div
                        className={`flex-1 h-1 ${
                          idx === selectedOrder.timeline.length - 1
                            ? "bg-transparent"
                            : step.completed
                            ? "bg-emerald-500"
                            : "bg-slate-200"
                        }`}
                      />
                    </div>
                    <span
                      className={`mt-1.5 text-[11px] font-bold hidden sm:block truncate max-w-full px-0.5 ${
                        step.current
                          ? "text-amber-700"
                          : step.completed
                          ? "text-emerald-800"
                          : "text-slate-400"
                      }`}
                    >
                      {SHORT_STAGE_LABELS[idx]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Press & Logistics Metadata Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5 text-blue-600" />
                  Assigned Press Machine
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  {selectedOrder.assignedMachine || "Heidelberg Offset XL 75"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  DTP Lead: {selectedOrder.assignedDesigner || "Jason Tan"}
                </p>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  Delivery & Tracking
                </span>
                <p className="text-xs font-bold text-slate-900 mt-1">
                  {selectedOrder.deliveryMethod}
                </p>
                <p className="text-[11px] font-mono text-emerald-700 font-semibold mt-0.5 tabular-nums">
                  Tracking: {selectedOrder.trackingCode}
                </p>
              </div>

              <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  Quantity & Total (incl. SST)
                </span>
                <p className="text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
                  {selectedOrder.quantity} pcs • RM{" "}
                  {selectedOrder.totalRm.toFixed(2)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Est. Arrival: {selectedOrder.estimatedDelivery}
                </p>
              </div>
            </div>

            {/* Vertical Step-by-Step Timeline from Design Submit to Received */}
            <div className="space-y-4 pt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {t.customer.trackTimelineHeader}
              </h3>

              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {selectedOrder.timeline.map((step, idx) => {
                  const title =
                    lang === "ms"
                      ? step.titleMs
                      : lang === "zh"
                      ? step.titleZh
                      : step.titleEn;

                  return (
                    <div
                      key={idx}
                      className="relative flex items-start justify-between gap-4"
                    >
                      {/* Node Circle */}
                      <div
                        className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold border-2 ${
                          step.completed
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : step.current
                            ? "bg-amber-400 border-amber-400 text-black ring-4 ring-amber-400/20"
                            : "bg-white border-slate-300 text-slate-400"
                        }`}
                      >
                        {step.completed ? "✓" : idx + 1}
                      </div>

                      <div
                        className={`flex-1 p-3.5 rounded-2xl border transition-all ${
                          step.current
                            ? "bg-amber-50/70 border-amber-300 shadow-apple-sm"
                            : step.completed
                            ? "bg-emerald-50/25 border-emerald-200/70"
                            : "bg-slate-50/60 border-slate-200/60 opacity-75"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                            {title}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                            {step.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {step.description}
                        </p>
                        {step.actor && (
                          <p className="text-[11px] font-semibold text-slate-500 mt-1">
                            Handled by: {step.actor}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PREVIOUS ORDERS & ONE-CLICK REORDER */}
      {activeTab === "previous" && (
        <div className="bg-white rounded-[22px] p-6 shadow-apple-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
              {t.customer.tabPreviousOrders}
            </h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Showing {orders.length} orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-3">Order #</th>
                  <th className="py-3 px-3">Product & Design</th>
                  <th className="py-3 px-3">Specs & Dimensions</th>
                  <th className="py-3 px-3">Qty</th>
                  <th className="py-3 px-3">Total (RM)</th>
                  <th className="py-3 px-3">Current Stage</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-900 tabular-nums">
                      {ord.orderNumber}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {ord.createdAt}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="font-bold text-slate-900 block">
                        {ord.designName}
                      </span>
                      <span className="text-[11px] text-blue-600 uppercase font-semibold">
                        {ord.product}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-600">
                      {ord.dimensionLabel}
                      <span className="block text-[11px] text-slate-400">
                        {ord.paperStock}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-800 tabular-nums">
                      {ord.quantity} pcs
                    </td>
                    <td className="py-3.5 px-3 font-extrabold text-emerald-700 tabular-nums">
                      RM {ord.totalRm.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2.5 py-1 rounded-full whitespace-nowrap text-[11px] font-bold uppercase bg-amber-100 text-amber-900">
                        {ord.currentStage.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right space-x-2">
                      <button
                        onClick={() => {
                          setSelectedOrderId(ord.id);
                          setActiveTab("timeline");
                        }}
                        className="press px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                      >
                        Track Timeline
                      </button>
                      <button
                        onClick={() => {
                          const design =
                            allAvailableDesigns.find(
                              (d) => d.id === ord.designId
                            ) || allAvailableDesigns[0]!;
                          createOrderFromDesign({
                            product: ord.product,
                            design,
                            dimensionLabel: ord.dimensionLabel,
                            paperStock: ord.paperStock,
                            finishing: ord.finishing,
                            quantity: ord.quantity,
                            totalRm: ord.totalRm,
                            deliveryMethod: ord.deliveryMethod,
                          });
                          setActiveTab("timeline");
                        }}
                        className="press px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs"
                      >
                        {t.customer.reorderBtn}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MY GENERATED & SAVED DESIGNS */}
      {activeTab === "designs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                {t.customer.tabMyDesigns} ({savedDesigns.length})
              </h2>
              <p className="text-xs text-slate-500">
                Includes AI-generated layouts and custom designs saved from the
                Interactive Canvas Studio.
              </p>
            </div>
            <button
              onClick={() => openStudioWithProduct("visiting-card", "ai")}
              className="press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-medium shadow-apple-sm transition"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Generate New Design with AI</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedDesigns.map((des) => (
              <div
                key={des.id}
                className="bg-white rounded-[22px] shadow-apple-sm hover:shadow-apple-md transition overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Real Scaled Artwork Preview Header */}
                  <div className="theme-fixed p-3.5 bg-slate-900/95 border-b border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full whitespace-nowrap text-[11px] font-bold uppercase bg-white/15 text-white">
                        {des.product}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-black">
                        {des.source === "ai" ? "AI Gallery Synthesized" : "Custom Saved"}
                      </span>
                    </div>

                    <ArtworkThumbnail
                      design={des}
                      allowFlip={true}
                    />

                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-amber-400" />
                        {des.elements.length} Interactive Layers
                      </span>
                      <span>
                        {des.finishBadge || `${des.backgrounds.length} Sides`}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {lang === "ms"
                        ? des.nameMs
                        : lang === "zh"
                        ? des.nameZh
                        : des.nameEn}
                    </h3>
                    {des.aiPromptUsed && (
                      <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <strong className="text-indigo-600">AI Prompt:</strong>{" "}
                        {des.aiPromptUsed}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Saved: {des.createdAt || "2026-10-22"} • Base RM{" "}
                      {des.basePriceRm}
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/90 border-t border-slate-200/80 grid grid-cols-2 gap-2">
                  <button
                    onClick={() =>
                      openStudioWithProduct(des.product, "store", des)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200/90 text-xs font-bold transition shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t.customer.editInStudioBtn}</span>
                  </button>
                  <button
                    onClick={() => handleQuickOrderWithDesign(des)}
                    className="press inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-medium transition shadow-xs"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Order Print</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CREATE NEW ORDER WITH DESIGN */}
      {activeTab === "new-order" && (
        <div className="bg-white rounded-[22px] p-6 sm:p-8 shadow-apple-sm max-w-3xl mx-auto space-y-6">
          <div className="border-b border-slate-200/80 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              DIRECT PRESS SUBMISSION
            </span>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
              {t.customer.tabNewOrder}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any of your AI-generated, saved, or store designs below and
              configure your print run with instant MYR (RM) + 6% SST pricing.
            </p>
          </div>

          <form
            onSubmit={handleCreateOrderSubmit}
            className="space-y-4 text-xs sm:text-sm"
          >
            <div className="space-y-3">
              <label htmlFor="cp-design" className="font-bold text-slate-700 block">
                1. Choose Saved / AI / Store Design Artwork
              </label>
              <select
                id="cp-design"
                value={selectedDesignId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedDesignId(nextId);
                  const d = allAvailableDesigns.find((x) => x.id === nextId);
                  if (d) {
                    setNewOrderStockIdx(0);
                    setNewOrderFinish(FINISHING_OPTIONS[d.product][0]);
                  }
                }}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-bold text-slate-900 bg-slate-50"
              >
                {allAvailableDesigns.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.product.toUpperCase()}] {d.nameEn} (
                    {d.source.toUpperCase()})
                  </option>
                ))}
              </select>

              {chosenDesign && (
                <div className="theme-fixed p-3.5 rounded-2xl bg-slate-900 border border-slate-800 max-w-md">
                  <ArtworkThumbnail
                    key={chosenDesign.id}
                    design={chosenDesign}
                    allowFlip={true}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cp-stock" className="font-bold text-slate-700 block mb-1.5">
                  2. Paper / Material Stock
                </label>
                <select
                  id="cp-stock"
                  value={newOrderStockIdx}
                  onChange={(e) => setNewOrderStockIdx(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-800 bg-white"
                >
                  {stockList.map((s, idx) => (
                    <option key={idx} value={idx}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cp-finish" className="font-bold text-slate-700 block mb-1.5">
                  3. Finishing & Post-Press
                </label>
                <select
                  id="cp-finish"
                  value={newOrderFinish}
                  onChange={(e) => setNewOrderFinish(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-800 bg-white"
                >
                  {finishList.map((f, idx) => (
                    <option key={idx} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cp-quantity" className="font-bold text-slate-700 block mb-1.5">
                  4. Quantity
                </label>
                <input
                  id="cp-quantity"
                  type="number"
                  min={1}
                  max={20000}
                  value={newOrderQty}
                  onChange={(e) =>
                    setNewOrderQty(
                      Math.max(1, Number(e.target.value) || 100)
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cp-delivery" className="font-bold text-slate-700 block mb-1.5">
                  5. Malaysian Delivery Method
                </label>
                <select
                  id="cp-delivery"
                  value={newOrderDelivery}
                  onChange={(e) => setNewOrderDelivery(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-800 bg-white"
                >
                  <option>Lalamove Same-Day Express (Klang Valley)</option>
                  <option>PosLaju Corporate Malaysia</option>
                  <option>GDEX Nationwide Courier</option>
                  <option>Self-Pickup (Shah Alam Press Hub)</option>
                </select>
              </div>
            </div>

            {/* Live MYR Price Summary Box */}
            <div className="theme-fixed bg-slate-950 text-white rounded-2xl p-4 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Deliver to: {customerProfile.address}</span>
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Subtotal: RM {calcNewOrderSubtotalRm.toFixed(2)} + 6% SST: RM{" "}
                  {calcNewOrderSstRm.toFixed(2)}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block">
                  Total Payable (MYR)
                </span>
                <span className="text-xl font-extrabold text-white tabular-nums">
                  RM {calcNewOrderTotalRm.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  chosenDesign &&
                  openStudioWithProduct(
                    chosenDesign.product,
                    "store",
                    chosenDesign
                  )
                }
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition"
              >
                Customize Artwork First
              </button>
              <button
                type="submit"
                className="press px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-apple-sm transition"
              >
                {t.customer.createNewOrderBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
