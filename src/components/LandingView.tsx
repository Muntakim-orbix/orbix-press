"use client";

import React, { useState } from "react";
import { usePress } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import { DesignTemplate, ProductCategory } from "@/types/press";
import {
  CreditCard,
  BookOpen,
  Calendar,
  Flag,
  Sparkles,
  ChevronRight,
  Truck,
  ShieldCheck,
  Clock,
  Layers,
  Users,
  Calculator,
  Palette,
  Check,
  ScanLine,
  ReceiptText,
  Box,
} from "lucide-react";
import { ArtworkThumbnail } from "./ArtworkThumbnail";
import { Design3DModal } from "./Design3DPreview";
import {
  CanvasElementBody,
  canvasRootStyle,
  elementBoxStyle,
} from "./CanvasElementView";

export const LandingView: React.FC = () => {
  const {
    lang,
    openStudioWithProduct,
    setActiveView,
    openWorkspace,
    templates,
    orders,
    designerSubmissions,
    equipmentList,
    invoices,
  } = usePress();

  const t = TRANSLATIONS[lang];

  const [heroCardSide, setHeroCardSide] = useState<"front" | "back">("front");
  const [preview3D, setPreview3D] = useState<DesignTemplate | null>(null);
  // The hero shows the flagship store card, rendered exactly as in the Studio
  const heroCard = templates.find((tpl) => tpl.id === "tpl-vc-kopi");
  const [heroShowBleed, setHeroShowBleed] = useState<boolean>(false);

  const [previewIdxByProduct, setPreviewIdxByProduct] = useState<
    Record<ProductCategory, number>
  >({
    "visiting-card": 0,
    brochure: 0,
    calendar: 0,
    banner: 0,
  });

  const services: {
    id: ProductCategory;
    title: string;
    desc: string;
    priceRm: string;
    unit: string;
    dimensions: string;
    tint: string;
    icon: React.ReactNode;
    specs: string[];
  }[] = [
    {
      id: "visiting-card",
      title: t.nav.visitingCard,
      desc: t.services.visitingCardDesc,
      priceRm: "RM 45",
      unit: "100 pcs",
      dimensions: "90×54 · 65×65 · 85×48 mm",
      tint: "text-amber-600",
      icon: <CreditCard className="w-5 h-5" />,
      specs: ["310gsm Art Card", "Spot UV & Gold Foil", "Front & back"],
    },
    {
      id: "brochure",
      title: t.nav.brochure,
      desc: t.services.brochureDesc,
      priceRm: "RM 320",
      unit: "1,000 pcs",
      dimensions: "A4 Tri-Fold · Bi-Fold · A3",
      tint: "text-blue-600",
      icon: <BookOpen className="w-5 h-5" />,
      specs: ["157gsm Art Paper", "Fold-line guides", "Inside & outside"],
    },
    {
      id: "calendar",
      title: t.nav.calendar,
      desc: t.services.calendarDesc,
      priceRm: "RM 480",
      unit: "100 sets",
      dimensions: "Desk Tent 210×150 mm · Wall A3",
      tint: "text-emerald-600",
      icon: <Calendar className="w-5 h-5" />,
      specs: ["2027 MY holidays", "Lunar & Hijri dates", "700gsm stand"],
    },
    {
      id: "banner",
      title: t.nav.banner,
      desc: t.services.bannerDesc,
      priceRm: "RM 95",
      unit: "unit",
      dimensions: "Outdoor 8×4 ft · Roll-Up 2×6 ft",
      tint: "text-rose-600",
      icon: <Flag className="w-5 h-5" />,
      specs: ["380gsm UV tarpaulin", "Brass eyelets", "Aluminium stand"],
    },
  ];

  const activeOrder = orders[0];
  const activeOrderDone = activeOrder
    ? activeOrder.timeline.filter((s) => s.completed).length
    : 0;
  const activeOrderPct = activeOrder
    ? Math.round((activeOrderDone / activeOrder.timeline.length) * 100)
    : 0;
  const activeStage = activeOrder
    ? activeOrder.timeline.find((s) => !s.completed)
    : undefined;
  const stageTitle = (s: { titleEn: string; titleMs: string; titleZh: string }) =>
    lang === "ms" ? s.titleMs : lang === "zh" ? s.titleZh : s.titleEn;
  const sampleInvoice = invoices.find((i) => i.status === "Paid") || invoices[0];
  const rm = (n: number) =>
    `RM ${n.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const runningMachines = equipmentList.filter((e) => e.status === "Running").length;
  const pendingReviews = designerSubmissions.filter(
    (s) => s.status === "pending_review"
  ).length;
  const paidInvoicesCount = invoices.filter((i) => i.status === "Paid").length;

  const stats = [
    { label: t.hero.stat1Label, icon: <Clock className="w-4 h-4" /> },
    { label: t.hero.stat2Label, icon: <Layers className="w-4 h-4" /> },
    { label: t.hero.stat3Label, icon: <ScanLine className="w-4 h-4" /> },
    { label: t.hero.stat4Label, icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="pb-8">
      {/* ================================================================
          HERO
         ================================================================ */}
      <section className="hero-stage relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 text-center">
          <button
            onClick={() => openStudioWithProduct("visiting-card", "ai")}
            className="press group inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full bg-white shadow-apple-sm text-[13px] text-slate-700 hover:text-slate-900"
          >
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              AI
            </span>
            <span>{t.hero.badge}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5" />
          </button>

          <h1 className="mt-6 whitespace-pre-line text-[40px] leading-[1.05] sm:text-6xl lg:text-[76px] font-semibold tracking-tighter text-slate-900">
            {t.hero.title}
          </h1>

          <p className="mt-5 mx-auto max-w-2xl text-[17px] sm:text-xl leading-relaxed text-slate-500">
            {t.hero.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => openStudioWithProduct("visiting-card", "store")}
              className="btn-primary px-6 py-3 text-[17px]"
            >
              {t.hero.ctaStudio}
            </button>
            <button
              onClick={() => openStudioWithProduct("visiting-card", "ai")}
              className="btn-secondary px-6 py-3 text-[17px] bg-white shadow-apple-sm hover:bg-white"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              {t.services.generateAi}
            </button>
          </div>
          <button
            onClick={() => setActiveView("customer-portal")}
            className="link-chevron mt-4 text-[17px]"
          >
            {t.hero.ctaTrack}
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Product stage: floating, flippable card proof */}
          <div className="relative mt-14 sm:mt-16 mx-auto max-w-xl [perspective:1400px]">
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 bottom-[-28px] w-[78%] h-10 rounded-[50%] bg-black/25 blur-2xl"
            />
            <button
              type="button"
              onClick={() => setHeroCardSide(heroCardSide === "front" ? "back" : "front")}
              className="theme-fixed relative block w-full text-left [transform-style:preserve-3d] motion-safe:animate-float rounded-[22px]"
            >
              {/* The card artwork is decorative; the button's name is this text (WCAG 2.5.3). */}
              <span className="sr-only">{heroCardSide === "front" ? "Show back of card" : "Show front of card"}</span>
              <div
                aria-hidden="true"
                className="relative rounded-[22px] overflow-hidden shadow-apple-xl ring-1 ring-black/10 aspect-[90/54] transition-transform duration-700 ease-spring"
              >
                {heroCard && (
                  <div
                    style={{
                      ...canvasRootStyle,
                      backgroundColor:
                        heroCard.backgrounds.find((bg) => bg.sideId === heroCardSide)
                          ?.backgroundColor,
                    }}
                    className="absolute inset-0"
                  >
                    {heroCard.elements
                      .filter((el) => el.sideId === heroCardSide)
                      .map((el) => (
                        <div key={el.id} style={elementBoxStyle(el)} className="absolute">
                          <CanvasElementBody el={el} />
                        </div>
                      ))}
                    <div className="absolute inset-0 paper-proof-sheen pointer-events-none" />
                  </div>
                )}

                {heroShowBleed && (
                  <>
                    <div className="absolute inset-2 border border-dashed border-rose-500/90 rounded-[16px] pointer-events-none">
                      <span className="absolute -top-px left-3 text-[9px] font-medium bg-rose-500 text-white px-1.5 rounded-b">
                        3 mm bleed
                      </span>
                    </div>
                    <div className="absolute inset-5 border border-dotted border-cyan-400 rounded-[10px] pointer-events-none">
                      <span className="absolute -bottom-px right-3 text-[9px] font-medium bg-cyan-500 text-white px-1.5 rounded-t">
                        Safe zone
                      </span>
                    </div>
                  </>
                )}
              </div>
            </button>
          </div>

          {/* Stage controls */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
            <div
              role="radiogroup"
              aria-label="Card side"
              className="inline-flex p-0.5 rounded-full bg-slate-900/[0.06]"
            >
              {(["front", "back"] as const).map((side) => (
                <button
                  key={side}
                  role="radio"
                  aria-checked={heroCardSide === side}
                  onClick={() => setHeroCardSide(side)}
                  className={`px-4 py-1.5 rounded-full text-[13px] capitalize transition-all ${
                    heroCardSide === side
                      ? "bg-elevated text-slate-900 shadow-apple-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {side}
                </button>
              ))}
            </div>
            <button
              role="switch"
              aria-checked={heroShowBleed}
              onClick={() => setHeroShowBleed(!heroShowBleed)}
              className={`press inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] transition-colors ${
                heroShowBleed
                  ? "bg-rose-500/10 text-rose-600"
                  : "bg-slate-900/[0.06] text-slate-500 hover:text-slate-900"
              }`}
            >
              <span
                className={`w-7 h-4 rounded-full p-0.5 transition-colors ${
                  heroShowBleed ? "bg-rose-500" : "bg-slate-300"
                }`}
              >
                <span
                  className={`block w-3 h-3 rounded-full bg-white shadow transition-transform duration-300 ease-spring ${
                    heroShowBleed ? "translate-x-3" : ""
                  }`}
                />
              </span>
              Bleed guides
            </button>
          </div>

          {/* Live order capsule */}
          {activeOrder && (
            <button
              onClick={() => setActiveView("customer-portal")}
              className="press group mt-6 inline-flex items-center gap-3 pl-3 pr-4 py-2.5 rounded-2xl bg-white shadow-apple-md text-left max-w-full"
            >
              <span className="relative flex w-2.5 h-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-emerald-500" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-slate-900 truncate">
                  {activeOrder.designName}
                </span>
                <span className="block text-[12px] text-slate-500 truncate">
                  {activeStage ? stageTitle(activeStage) : "Delivered"} · {activeOrderPct}%
                </span>
              </span>
              <span className="hidden sm:block w-24 h-1 rounded-full bg-slate-200 overflow-hidden shrink-0">
                <span
                  style={{ width: `${activeOrderPct}%` }}
                  className="block h-full bg-emerald-500 rounded-full"
                />
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </div>

        {/* Capability strip */}
        <div className="hairline-t bg-white/60">
          <ul className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-2 lg:grid-cols-4">
            {stats.map((st, idx) => (
              <li
                key={idx}
                className={`flex items-center gap-3 py-5 px-2 sm:px-4 ${
                  idx % 2 === 1 ? "pl-4 sm:pl-6" : ""
                } ${idx > 0 ? "lg:border-l border-black/[0.06]" : ""} ${
                  idx % 2 === 1 ? "border-l border-black/[0.06] lg:border-l" : ""
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-slate-900/[0.05] text-slate-700 flex items-center justify-center shrink-0">
                  {st.icon}
                </span>
                <span className="text-[13px] leading-snug text-slate-600">{st.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ================================================================
          PRODUCTS
         ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28">
        <div className="reveal max-w-3xl">
          <h2 className="text-[32px] sm:text-5xl font-semibold tracking-tighter text-slate-900 leading-[1.08]">
            {t.services.sectionTitle}
          </h2>
          <p className="mt-4 text-[17px] sm:text-xl text-slate-500 leading-relaxed">
            {t.services.sectionSubtitle}
          </p>
        </div>

        <div className="mt-10 sm:mt-14 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {services.map((srv) => {
            const categoryDesigns = templates.filter((tpl) => tpl.product === srv.id);
            const activeIdx = previewIdxByProduct[srv.id] || 0;
            const activeSample = categoryDesigns[activeIdx] || categoryDesigns[0];
            const sampleName = activeSample
              ? lang === "ms"
                ? activeSample.nameMs
                : lang === "zh"
                ? activeSample.nameZh
                : activeSample.nameEn
              : "";

            return (
              <article
                key={srv.id}
                className="reveal group bg-white rounded-[28px] shadow-apple-sm hover:shadow-apple-lg transition-shadow duration-500 overflow-hidden flex flex-col"
              >
                <header className="px-6 sm:px-8 pt-7 sm:pt-8 flex items-start justify-between gap-4">
                  <div>
                    <span className={`inline-flex ${srv.tint}`}>{srv.icon}</span>
                    <h3 className="mt-2 text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900">
                      {srv.title}
                    </h3>
                    <p className="mt-1 text-[14px] text-slate-500">{srv.dimensions}</p>
                  </div>
                  <div className="text-right shrink-0 pt-1">
                    <p className="text-[12px] text-slate-500">{t.services.startingFrom}</p>
                    <p className="text-xl font-semibold text-slate-900 tabular-nums tracking-tight">
                      {srv.priceRm}
                    </p>
                    <p className="text-[12px] text-slate-500 tabular-nums">/ {srv.unit}</p>
                  </div>
                </header>

                {/* Artwork stage */}
                {activeSample && (
                  <div className="mx-4 sm:mx-6 mt-6 rounded-[20px] bg-slate-50 px-5 sm:px-8 pt-6 sm:pt-8 pb-5">
                    <button
                      type="button"
                      onClick={() => openStudioWithProduct(srv.id, "store", activeSample)}
                      className="block w-full text-left cursor-pointer transition-transform duration-500 ease-spring group-hover:scale-[1.015]"
                      title="Open this design in the Studio"
                    >
                      <ArtworkThumbnail
                        key={activeSample.id}
                        design={activeSample}
                        bothSides
                      />
                    </button>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <p className="text-[13px] text-slate-600 truncate min-w-0">
                        {sampleName}
                      </p>
                      <button
                        type="button"
                        onClick={() => setPreview3D(activeSample)}
                        className="press shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-medium bg-slate-900/[0.06] hover:bg-slate-900/[0.1] text-slate-700"
                      >
                        <Box className="w-3.5 h-3.5" />
                        View in 3D
                      </button>
                      <div
                        role="radiogroup"
                        aria-label={`${srv.title} templates`}
                        className="flex items-center gap-1.5 shrink-0"
                      >
                        {categoryDesigns.map((tpl, idx) => {
                          const isSelected = idx === activeIdx;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              aria-label={tpl.categoryTag}
                              title={tpl.categoryTag}
                              onClick={() =>
                                setPreviewIdxByProduct((prev) => ({
                                  ...prev,
                                  [srv.id]: idx,
                                }))
                              }
                              className="p-1 -m-0.5"
                            >
                              <span
                                className={`block h-2 rounded-full transition-all duration-300 ease-spring ${
                                  isSelected
                                    ? "w-5 bg-slate-900"
                                    : "w-2 bg-slate-300 hover:bg-slate-400"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="px-6 sm:px-8 pt-5 flex-1">
                  <p className="text-[15px] text-slate-600 leading-relaxed">{srv.desc}</p>
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
                    {srv.specs.map((b) => (
                      <li key={b} className="inline-flex items-center gap-1.5 text-[13px] text-slate-500">
                        <Check className="w-3.5 h-3.5 text-slate-400" strokeWidth={2.5} />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>

                <footer className="px-6 sm:px-8 pt-6 pb-7 flex flex-wrap items-center gap-x-3 gap-y-3">
                  <button
                    onClick={() => openStudioWithProduct(srv.id, "store", activeSample)}
                    className="btn-primary"
                  >
                    {t.services.chooseStore}
                  </button>
                  <button
                    onClick={() => openStudioWithProduct(srv.id, "ai")}
                    className="btn-secondary"
                  >
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    {t.services.generateAi}
                  </button>
                  <button
                    onClick={() => openStudioWithProduct(srv.id, "blank")}
                    className="link-chevron text-[15px] ml-auto"
                  >
                    {t.services.startBlank}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* ================================================================
          WHY — bento
         ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28">
        <h2 className="reveal max-w-3xl text-[32px] sm:text-5xl font-semibold tracking-tighter text-slate-900 leading-[1.08]">
          From proof to doorstep.
          <span className="text-slate-500"> Every step in view.</span>
        </h2>

        <div className="mt-10 sm:mt-14 grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Live pipeline */}
          <div className="reveal theme-fixed lg:col-span-2 rounded-[28px] bg-slate-950 text-white p-7 sm:p-10 overflow-hidden relative ring-1 ring-inset ring-white/10">
            <div
              aria-hidden="true"
              className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-blue-600/25 blur-3xl"
            />
            <div className="relative">
              <p className="text-[13px] font-semibold text-blue-400">Live production</p>
              <h3 className="mt-2 text-2xl sm:text-[32px] font-semibold tracking-tight leading-tight max-w-md">
                Seven stages. One glance.
              </h3>
              <p className="mt-3 text-[15px] text-slate-400 max-w-md leading-relaxed">
                Pre-press, press, finishing, QC and dispatch update in real time — the
                same timeline your customers see.
              </p>

              {activeOrder && (
                <div className="mt-8">
                  <div className="flex items-center justify-between text-[13px] mb-4">
                    <span className="text-slate-300 truncate">
                      <span className="font-mono text-slate-400 mr-2">{activeOrder.orderNumber}</span>
                      {activeOrder.designName}
                    </span>
                    <span className="text-slate-400 tabular-nums shrink-0 ml-3">{activeOrderPct}%</span>
                  </div>
                  <ol className="grid grid-cols-7 gap-1.5">
                    {activeOrder.timeline.map((stage, i) => {
                      const current = !stage.completed && i === activeOrderDone;
                      return (
                        <li key={i} className="space-y-2 min-w-0">
                          <span
                            className={`block h-1.5 rounded-full ${
                              stage.completed
                                ? "bg-emerald-400"
                                : current
                                ? "bg-amber-400 motion-safe:animate-pulse"
                                : "bg-white/10"
                            }`}
                          />
                          <span
                            className={`hidden sm:block text-[11px] leading-tight truncate ${
                              stage.completed || current ? "text-slate-300" : "text-slate-400"
                            }`}
                          >
                            {stageTitle(stage)}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              <button
                onClick={() => setActiveView("customer-portal")}
                className="mt-8 inline-flex items-center gap-0.5 text-[15px] text-blue-400 hover:underline underline-offset-4"
              >
                Open order timeline
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Press-ready */}
          <div className="reveal rounded-[28px] bg-white shadow-apple-sm p-7 sm:p-10 flex flex-col">
            <p className="text-[13px] font-semibold text-rose-600">Press-ready</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight leading-tight text-slate-900">
              Bleed, safe zone and CMYK, built in.
            </h3>
            <div className="mt-8 flex-1 flex items-center justify-center">
              <div className="relative w-full max-w-[240px] aspect-[90/54] rounded-xl bg-gradient-to-br from-slate-100 to-slate-200">
                <div className="absolute inset-2 border border-dashed border-rose-500 rounded-lg" />
                <div className="absolute inset-5 border border-dotted border-cyan-500 rounded-md" />
                <span className="absolute -left-1 top-1/2 -translate-x-full -translate-y-1/2 text-[10px] text-slate-600 pr-1.5 tabular-nums">54</span>
                <span className="absolute left-1/2 -bottom-1 translate-y-full -translate-x-1/2 text-[10px] text-slate-600 pt-1 tabular-nums">90 mm</span>
              </div>
            </div>
          </div>

          {/* AI */}
          <div className="reveal rounded-[28px] bg-white shadow-apple-sm p-7 sm:p-10">
            <p className="text-[13px] font-semibold text-purple-600">AI layouts</p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight leading-tight text-slate-900">
              Three languages. One tap.
            </h3>
            <div className="mt-6 space-y-2">
              {[
                ["EN", "Managing Director"],
                ["BM", "Pengarah Urusan"],
                ["中文", "董事总经理"],
              ].map(([code, text]) => (
                <div
                  key={code}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50"
                >
                  <span className="w-9 text-[11px] font-semibold text-slate-500">{code}</span>
                  <span className="text-[15px] text-slate-800">{text}</span>
                </div>
              ))}
            </div>
            <button
              onClick={() => openStudioWithProduct("visiting-card", "ai")}
              className="link-chevron mt-6 text-[15px]"
            >
              Try the AI generator
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Billing */}
          <div className="reveal lg:col-span-2 rounded-[28px] bg-white shadow-apple-sm p-7 sm:p-10 grid sm:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-[13px] font-semibold text-amber-700">Billing</p>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight leading-tight text-slate-900">
                Quotes become SST invoices in a click.
              </h3>
              <p className="mt-3 text-[15px] text-slate-500 leading-relaxed">
                Ringgit pricing, 6% SST and FPX or DuitNow settlement — reconciled for
                your accounts team.
              </p>
            </div>
            {sampleInvoice && (
              <div className="rounded-2xl bg-slate-50 p-5 space-y-3 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-slate-900 font-medium min-w-0">
                    <ReceiptText className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{sampleInvoice.invoiceNumber}</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[12px] font-medium shrink-0 ${
                      sampleInvoice.status === "Paid"
                        ? "bg-emerald-500/10 text-emerald-700"
                        : "bg-amber-500/10 text-amber-700"
                    }`}
                  >
                    {sampleInvoice.status}
                  </span>
                </div>
                <p className="text-[13px] text-slate-500 truncate">{sampleInvoice.clientCompany}</p>
                <div className="hairline-t pt-3 space-y-1.5 text-slate-500 tabular-nums">
                  <div className="flex justify-between"><span>Subtotal</span><span>{rm(sampleInvoice.subtotalRm)}</span></div>
                  <div className="flex justify-between"><span>SST 6%</span><span>{rm(sampleInvoice.sstRm)}</span></div>
                  <div className="flex justify-between text-slate-900 font-semibold">
                    <span>Total</span><span>{rm(sampleInvoice.totalRm)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================
          WORKSPACES
         ================================================================ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28">
        <div className="reveal flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h2 className="max-w-2xl text-[32px] sm:text-5xl font-semibold tracking-tighter text-slate-900 leading-[1.08]">
            One system. Every desk.
          </h2>
          <p className="text-[17px] text-slate-500 max-w-md leading-relaxed">
            Customers, operations, pre-press and accounts work from the same live data.
          </p>
        </div>

        <div className="reveal mt-10 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: "Customer",
              desc: "Track every order, reorder past runs and keep saved designs.",
              metric: orders.length,
              metricLabel: "active orders",
              icon: <Truck className="w-5 h-5" />,
              tint: "bg-emerald-500",
              action: () => openWorkspace("customer"),
            },
            {
              title: "Operations",
              desc: "Advance stages, approve proofs, schedule presses and stock.",
              metric: `${runningMachines}/${equipmentList.length}`,
              metricLabel: "presses running",
              icon: <Users className="w-5 h-5" />,
              tint: "bg-blue-600",
              action: () => openWorkspace("admin"),
            },
            {
              title: "Pre-Press",
              desc: "Preflight 300 DPI CMYK artwork and send plates for review.",
              metric: pendingReviews,
              metricLabel: "awaiting review",
              icon: <Palette className="w-5 h-5" />,
              tint: "bg-purple-500",
              action: () => openWorkspace("design"),
            },
            {
              title: "Accounts",
              desc: "Issue RM quotations and SST invoices, record FPX payments.",
              metric: paidInvoicesCount,
              metricLabel: "invoices paid",
              icon: <Calculator className="w-5 h-5" />,
              tint: "bg-amber-500",
              action: () => openWorkspace("accounts"),
            },
          ].map((ws) => (
            <button
              key={ws.title}
              onClick={ws.action}
              className="press group text-left rounded-[24px] bg-white shadow-apple-sm hover:shadow-apple-lg p-6 flex flex-col transition-shadow duration-500"
            >
              <span
                className={`w-10 h-10 rounded-[12px] ${ws.tint} text-white flex items-center justify-center shadow-apple-sm`}
              >
                {ws.icon}
              </span>
              <h3 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
                {ws.title}
              </h3>
              <p className="mt-1.5 text-[14px] text-slate-500 leading-relaxed flex-1">
                {ws.desc}
              </p>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <p className="text-[28px] font-semibold tracking-tight text-slate-900 tabular-nums leading-none">
                    {ws.metric}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500">{ws.metricLabel}</p>
                </div>
                <span className="w-8 h-8 rounded-full bg-slate-900/[0.05] group-hover:bg-blue-600 group-hover:text-white text-slate-500 flex items-center justify-center transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {preview3D && (
        <Design3DModal
          design={preview3D}
          title={lang === "ms" ? preview3D.nameMs : lang === "zh" ? preview3D.nameZh : preview3D.nameEn}
          onClose={() => setPreview3D(null)}
        />
      )}
    </div>
  );
};
