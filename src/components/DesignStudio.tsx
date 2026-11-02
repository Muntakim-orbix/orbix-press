"use client";

import React, { useState, useRef } from "react";
import { usePress, createBlankDesign } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import {
  DIMENSION_PRESETS,
  PAPER_STOCK_OPTIONS,
  FINISHING_OPTIONS,
} from "@/data/mockData";
import {
  CanvasElement,
  CanvasElementType,
  DesignTemplate,
  ProductCategory,
  SideBackground,
} from "@/types/press";
import {
  CreditCard,
  BookOpen,
  Calendar,
  Flag,
  Store,
  Sparkles,
  FilePlus2,
  Type,
  Award,
  QrCode,
  Square,
  CalendarDays,
  ImageIcon,
  Box,
  BringToFront,
  SendToBack,
  MapPin,
  Trash2,
  Copy,
  Save,
  Send,
  ShoppingBag,
  Ruler,
  Eye,
  Grid,
  CheckCircle2,
  RefreshCw,
  Layers,
  FlipHorizontal,
  Undo2,
  Redo2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
  AlertTriangle,
  Sparkle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ArtworkThumbnail,
  SidePatternLayer,
  SideGraphicIllustration,
} from "./ArtworkThumbnail";
import {
  CanvasElementBody,
  canvasRootStyle,
  elementBoxStyle,
} from "./CanvasElementView";
import {
  IMAGE_CATEGORIES,
  IMAGE_LIBRARY,
  ImageCategory,
} from "@/data/imageLibrary";
import { MONTH_NAMES_EN } from "@/data/holidays";
import { Design3DModal } from "./Design3DPreview";

const AI_STYLE_PRESETS = [
  {
    id: "gold-batik",
    name: "Royal Gold & Espresso Batik (Luxury MY)",
    frontBg: "#1c1917",
    frontAccent: "#f59e0b",
    backBg: "#fffbeb",
    backAccent: "#92400e",
    textColor: "#ffffff",
    backTextColor: "#78350f",
    pattern: "batik-corner" as const,
  },
  {
    id: "klcc-emerald",
    name: "KLCC Corporate Emerald & Slate (Tech / Finance)",
    frontBg: "#0f172a",
    frontAccent: "#10b981",
    backBg: "#064e3b",
    backAccent: "#34d399",
    textColor: "#f8fafc",
    backTextColor: "#ecfdf5",
    pattern: "geometric-grid" as const,
  },
  {
    id: "penang-peranakan",
    name: "Penang Heritage Cobalt & Nyonya Coral",
    frontBg: "#1e3a8a",
    frontAccent: "#fb7185",
    backBg: "#eff6ff",
    backAccent: "#1d4ed8",
    textColor: "#ffffff",
    backTextColor: "#1e3a8a",
    pattern: "corporate-wave" as const,
  },
  {
    id: "oriental-festive",
    name: "Festive Crimson & Imperial Gold (Retail / CNY / Mega Sale)",
    frontBg: "#7f1d1d",
    frontAccent: "#facc15",
    backBg: "#fef2f2",
    backAccent: "#991b1b",
    textColor: "#ffffff",
    backTextColor: "#7f1d1d",
    pattern: "festive-arch" as const,
  },
];

export const DesignStudio: React.FC = () => {
  const {
    lang,
    role,
    studioProduct,
    setStudioProduct,
    studioMode,
    setStudioMode,
    activeDesign,
    setActiveDesign,
    templates,
    savedDesigns,
    saveDesignToLibrary,
    createOrderFromDesign,
    submitDesignForAdminReview,
    setActiveView,
    showToast,
  } = usePress();

  const t = TRANSLATIONS[lang];

  const productPresets = DIMENSION_PRESETS.filter(
    (d) => d.product === studioProduct
  );
  const currentPreset =
    DIMENSION_PRESETS.find((d) => d.id === activeDesign.dimensionId) ||
    productPresets[0] ||
    DIMENSION_PRESETS[0];

  const [customWidthMm, setCustomWidthMm] = useState<number>(
    currentPreset.widthMm
  );
  const [customHeightMm, setCustomHeightMm] = useState<number>(
    currentPreset.heightMm
  );
  const [activeSideId, setActiveSideId] = useState<string>(
    currentPreset.sides[0]?.id || "front"
  );
  const [showBothSides, setShowBothSides] = useState<boolean>(true);
  const [proofMode, setProofMode] = useState<boolean>(false);
  const [canvasZoom, setCanvasZoom] = useState<number>(100);
  const [showBleedGuide, setShowBleedGuide] = useState<boolean>(true);
  const [showGridLines, setShowGridLines] = useState<boolean>(true);
  const [showPhotoPicker, setShowPhotoPicker] = useState<boolean>(false);
  const [show3D, setShow3D] = useState<boolean>(false);
  const [photoCategory, setPhotoCategory] = useState<ImageCategory | "All">(
    "All"
  );
  const [selectedElementId, setSelectedElementId] = useState<string | null>(
    activeDesign.elements[0]?.id || null
  );

  // Undo / Redo History Stack for Apple Pro Studio Ergonomics
  const [history, setHistory] = useState<DesignTemplate[]>([activeDesign]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  const commitDesignChange = (
    updater:
      | DesignTemplate
      | ((prev: DesignTemplate) => DesignTemplate),
    recordHistory = true
  ) => {
    setActiveDesign((prev) => {
      const next =
        typeof updater === "function" ? updater(prev) : updater;
      if (recordHistory) {
        setHistory((h) => {
          const sliced = h.slice(0, historyIdx + 1);
          return [...sliced.slice(-18), JSON.parse(JSON.stringify(next))];
        });
        setHistoryIdx((idx) => Math.min(idx + 1, 18));
      }
      return next;
    });
  };

  const handleUndo = () => {
    if (historyIdx > 0) {
      const targetIdx = historyIdx - 1;
      const snapshot = history[targetIdx];
      if (snapshot) {
        setHistoryIdx(targetIdx);
        setActiveDesign(JSON.parse(JSON.stringify(snapshot)));
      }
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const targetIdx = historyIdx + 1;
      const snapshot = history[targetIdx];
      if (snapshot) {
        setHistoryIdx(targetIdx);
        setActiveDesign(JSON.parse(JSON.stringify(snapshot)));
      }
    }
  };

  // Dragging & Smart Alignment Guides on Interactive Canvas
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number }>({
    dx: 0,
    dy: 0,
  });
  const [snapGuideX, setSnapGuideX] = useState<boolean>(false);
  const [snapGuideY, setSnapGuideY] = useState<boolean>(false);

  // AI Generator Form & Gallery Simulation State
  const [aiCompany, setAiCompany] = useState("Warisan Batik & Kopi Sdn Bhd");
  const [aiTagline, setAiTagline] = useState(
    "Authentic Malaysian Craft & Specialty Roastery • Halal Certified"
  );
  const [aiContact, setAiContact] = useState(
    "+60 3-2148 9900 | hello@warisanmy.com | Bukit Bintang, 55100 Kuala Lumpur"
  );
  const [aiIndustry, setAiIndustry] = useState(
    "F&B / Kopitiam & Hospitality"
  );
  const [aiStyleId, setAiStyleId] = useState("gold-batik");
  const [aiLangMode, setAiLangMode] = useState("Trilingual (BM + EN + 中文)");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiSimStage, setAiSimStage] = useState<string | null>(null);
  const [aiGalleryIdx, setAiGalleryIdx] = useState<number>(0);
  const [aiPersonalizeBrand, setAiPersonalizeBrand] = useState<boolean>(false);

  // Print Order Spec State
  const stockOptions = PAPER_STOCK_OPTIONS[studioProduct];
  const finishingOptions = FINISHING_OPTIONS[studioProduct];
  const [selectedStockIdx, setSelectedStockIdx] = useState(0);
  const [selectedFinishing, setSelectedFinishing] = useState(
    finishingOptions[0]
  );
  const [quantity, setQuantity] = useState<number>(
    studioProduct === "visiting-card"
      ? 500
      : studioProduct === "brochure"
      ? 1000
      : studioProduct === "calendar"
      ? 200
      : 4
  );
  const [deliveryMethod, setDeliveryMethod] = useState(
    "Lalamove Same-Day Express (Klang Valley)"
  );

  // Switch product handler
  const handleSelectProduct = (prod: ProductCategory) => {
    setStudioProduct(prod);
    const matchingTpl =
      templates.find((tp) => tp.product === prod) || createBlankDesign(prod);
    const copy = JSON.parse(JSON.stringify(matchingTpl)) as DesignTemplate;
    commitDesignChange(copy);
    const preset =
      DIMENSION_PRESETS.find((d) => d.id === copy.dimensionId) ||
      DIMENSION_PRESETS.find((d) => d.product === prod)!;
    setCustomWidthMm(preset.widthMm);
    setCustomHeightMm(preset.heightMm);
    setActiveSideId(preset.sides[0].id);
    setSelectedElementId(copy.elements[0]?.id || null);
    setSelectedStockIdx(0);
    setSelectedFinishing(FINISHING_OPTIONS[prod][0]);
    setAiGalleryIdx(0);
    setQuantity(
      prod === "visiting-card"
        ? 500
        : prod === "brochure"
        ? 1000
        : prod === "calendar"
        ? 200
        : 4
    );
  };

  // Switch dimension preset
  const handleSelectDimension = (presetId: string) => {
    const preset = DIMENSION_PRESETS.find((d) => d.id === presetId);
    if (!preset) return;
    setCustomWidthMm(preset.widthMm);
    setCustomHeightMm(preset.heightMm);
    commitDesignChange((prev) => ({
      ...prev,
      dimensionId: preset.id,
    }));
  };

  // Active side background
  const currentSideBg: SideBackground =
    activeDesign.backgrounds.find((b) => b.sideId === activeSideId) || {
      sideId: activeSideId,
      backgroundColor: "#ffffff",
      accentColor: "#2563eb",
      pattern: "none",
    };

  const updateCurrentSideBg = (patch: Partial<SideBackground>) => {
    commitDesignChange((prev) => {
      const exists = prev.backgrounds.some((b) => b.sideId === activeSideId);
      const nextBgs = exists
        ? prev.backgrounds.map((b) =>
            b.sideId === activeSideId ? { ...b, ...patch } : b
          )
        : [
            ...prev.backgrounds,
            {
              sideId: activeSideId,
              backgroundColor: "#ffffff",
              accentColor: "#2563eb",
              pattern: "none" as const,
              ...patch,
            },
          ];
      return { ...prev, backgrounds: nextBgs };
    });
  };

  // Elements on current side
  const sideElements = activeDesign.elements.filter(
    (el) => el.sideId === activeSideId
  );
  const selectedElement =
    activeDesign.elements.find((el) => el.id === selectedElementId) || null;

  const updateElement = (
    id: string,
    patch: Partial<CanvasElement>,
    recordHistory = false
  ) => {
    commitDesignChange(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === id ? { ...el, ...patch } : el
        ),
      }),
      recordHistory
    );
  };

  const addCanvasElement = (type: CanvasElementType) => {
    const id = `el-${Date.now()}`;
    let newEl: CanvasElement = {
      id,
      sideId: activeSideId,
      type,
      x: 15,
      y: 25,
      width: 55,
      height: 20,
      content: "NEW TEXT LAYER / TEKS BAHARU",
      subContent: "Click to edit content, font, and color",
      fontSize: 15,
      fontFamily: "sans-serif",
      fontWeight: "bold",
      color:
        currentSideBg.backgroundColor === "#ffffff" ? "#0f172a" : "#ffffff",
    };

    if (type === "badge") {
      newEl = {
        ...newEl,
        width: 34,
        height: 18,
        content: "MALAYSIA BRAND",
        subContent: "ISO 9001 • HALAL MY",
        fontSize: 12,
        color: "#ffffff",
        backgroundColor: "#d97706",
        borderRadius: 8,
      };
    } else if (type === "qr") {
      newEl = {
        ...newEl,
        x: 72,
        y: 50,
        width: 20,
        height: 36,
        content: "DuitNow QR",
        subContent: "Scan & Pay / Web",
        fontSize: 10,
        color: "#0f172a",
        backgroundColor: "#ffffff",
        borderRadius: 8,
      };
    } else if (type === "shape") {
      newEl = {
        ...newEl,
        x: 10,
        y: 65,
        width: 80,
        height: 14,
        content: "PROMOSI ISTIMEWA • SPECIAL OFFER • 特惠礼遇",
        subContent: "",
        fontSize: 12,
        color: "#0f172a",
        backgroundColor: "#facc15",
        borderRadius: 6,
        textAlign: "center",
      };
    } else if (type === "calendar-grid") {
      newEl = {
        ...newEl,
        x: 8,
        y: 28,
        width: 84,
        height: 64,
        content: "",
        subContent: "",
        fontSize: 11,
        fontWeight: "semibold",
        color:
          currentSideBg.backgroundColor === "#ffffff" ? "#111111" : "#ffffff",
        accentColor: "#dc2626",
        calendarMonth: 7,
        calendarYear: 2027,
        calendarVariant: "month",
      };
    } else if (type === "contact-block") {
      newEl = {
        ...newEl,
        x: 10,
        y: 68,
        width: 65,
        height: 24,
        content: "+60 3-2148 9900  |  info@syarikat.com.my",
        subContent:
          "Level 15, Menara KLCC, Jalan Ampang, 50450 Kuala Lumpur",
        fontSize: 11,
        color:
          currentSideBg.backgroundColor === "#ffffff" ? "#334155" : "#fde68a",
      };
    }

    commitDesignChange((prev) => ({
      ...prev,
      elements: [...prev.elements, newEl],
    }));
    setSelectedElementId(id);
  };

  // Free photo: replaces the selected photo, otherwise adds a new layer
  // just above the side's other photos so existing text stays on top.
  const placePhoto = (src: string) => {
    if (selectedElement?.type === "image") {
      updateElement(selectedElement.id, { imageSrc: src }, true);
      return;
    }
    const id = `el-${Date.now()}`;
    const newEl: CanvasElement = {
      id,
      sideId: activeSideId,
      type: "image",
      x: 0,
      y: 0,
      width: 40,
      height: 100,
      content: "",
      fontSize: 11,
      fontFamily: "sans-serif",
      fontWeight: "normal",
      color: "#111111",
      imageSrc: src,
      imageFit: "cover",
    };
    commitDesignChange((prev) => {
      let insertAt = 0;
      prev.elements.forEach((e, i) => {
        if (e.sideId === activeSideId && e.type === "image") insertAt = i + 1;
      });
      const elements = [...prev.elements];
      elements.splice(insertAt, 0, newEl);
      return { ...prev, elements };
    });
    setSelectedElementId(id);
  };

  const moveSelectedLayer = (to: "front" | "back") => {
    if (!selectedElement) return;
    commitDesignChange((prev) => {
      const rest = prev.elements.filter((e) => e.id !== selectedElement.id);
      return {
        ...prev,
        elements:
          to === "front" ? [...rest, selectedElement] : [selectedElement, ...rest],
      };
    });
  };

  const deleteSelectedElement = () => {
    if (!selectedElementId) return;
    commitDesignChange((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => e.id !== selectedElementId),
    }));
    setSelectedElementId(null);
  };

  const duplicateSelectedElement = () => {
    if (!selectedElement) return;
    const copyId = `el-${Date.now()}`;
    const copy: CanvasElement = {
      ...selectedElement,
      id: copyId,
      x: Math.min(80, selectedElement.x + 5),
      y: Math.min(80, selectedElement.y + 5),
    };
    commitDesignChange((prev) => ({
      ...prev,
      elements: [...prev.elements, copy],
    }));
    setSelectedElementId(copyId);
  };

  // 1-Click Quick Alignment in Inspector (Apple Keynote / Figma UX)
  const alignSelectedElement = (
    mode: "left" | "center-h" | "right" | "center-v"
  ) => {
    if (!selectedElement) return;
    if (mode === "left") {
      updateElement(selectedElement.id, { x: 6, textAlign: "left" }, true);
    } else if (mode === "center-h") {
      const targetX = Math.max(
        4,
        Math.round(50 - selectedElement.width / 2)
      );
      updateElement(
        selectedElement.id,
        { x: targetX, textAlign: "center" },
        true
      );
    } else if (mode === "right") {
      const targetX = Math.max(4, Math.round(94 - selectedElement.width));
      updateElement(
        selectedElement.id,
        { x: targetX, textAlign: "right" },
        true
      );
    } else if (mode === "center-v") {
      const targetY = Math.max(
        6,
        Math.round(50 - selectedElement.height / 2)
      );
      updateElement(selectedElement.id, { y: targetY }, true);
    }
  };

  // Mouse drag handlers with Smart Center Snapping
  const handleElementMouseDown = (
    e: React.MouseEvent,
    el: CanvasElement
  ) => {
    e.stopPropagation();
    setSelectedElementId(el.id);
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickXPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const clickYPercent = ((e.clientY - rect.top) / rect.height) * 100;
    setDraggingId(el.id);
    setDragOffset({
      dx: clickXPercent - el.x,
      dy: clickYPercent - el.y,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!draggingId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseXPercent = ((e.clientX - rect.left) / rect.width) * 100;
    const mouseYPercent = ((e.clientY - rect.top) / rect.height) * 100;
    const activeEl = activeDesign.elements.find((x) => x.id === draggingId);
    const elW = activeEl?.width || 40;
    const elH = activeEl?.height || 20;

    let nextX = Math.max(
      0,
      Math.min(92, Math.round(mouseXPercent - dragOffset.dx))
    );
    let nextY = Math.max(
      0,
      Math.min(90, Math.round(mouseYPercent - dragOffset.dy))
    );

    // Smart snap to horizontal center (50%)
    const centerX = nextX + elW / 2;
    if (Math.abs(centerX - 50) <= 2.5) {
      nextX = Math.round(50 - elW / 2);
      setSnapGuideX(true);
    } else {
      setSnapGuideX(false);
    }

    // Smart snap to vertical center (50%)
    const centerY = nextY + elH / 2;
    if (Math.abs(centerY - 50) <= 2.5) {
      nextY = Math.round(50 - elH / 2);
      setSnapGuideY(true);
    } else {
      setSnapGuideY(false);
    }

    updateElement(draggingId, { x: nextX, y: nextY }, false);
  };

  const handleCanvasMouseUp = () => {
    if (draggingId) {
      setDraggingId(null);
      setSnapGuideX(false);
      setSnapGuideY(false);
    }
  };

  // Pre-Press Safe Zone Check
  const layersNearTrimEdge = sideElements.filter(
    (el) => el.x < 3 || el.y < 3 || el.x + el.width > 97
  );

  const autoFitSafeZone = () => {
    commitDesignChange((prev) => ({
      ...prev,
      elements: prev.elements.map((el) => {
        if (el.sideId !== activeSideId) return el;
        const safeW = Math.min(el.width, 88);
        const safeX = Math.max(6, Math.min(94 - safeW, el.x));
        const safeY = Math.max(6, Math.min(82, el.y));
        return { ...el, x: safeX, y: safeY, width: safeW };
      }),
    }));
    showToast("All layers aligned safely inside the 5mm Safe Zone margin.");
  };

  // Curated gallery designs for the current product category
  const galleryDesignsForProduct = templates.filter(
    (tp) => tp.product === studioProduct
  );

  // AI Design Synthesizer Simulation — Simulates multi-step AI generation & loads a real design from the gallery
  const handleGenerateAiDesign = (explicitGalleryTemplate?: DesignTemplate) => {
    if (isGeneratingAi) return;
    setIsGeneratingAi(true);
    setAiSimStage("1/3 Analyzing Malaysian industry & typography brief...");

    setTimeout(() => {
      setAiSimStage(
        "2/3 Synthesizing Front & Back vector motifs from CetakPro AI Gallery..."
      );
    }, 280);

    setTimeout(() => {
      setAiSimStage(
        "3/3 Calibrating 300 DPI CMYK plates & 3mm bleed safe zones..."
      );
    }, 560);

    setTimeout(() => {
      // Pick the requested gallery design or cycle through the curated gallery designs for this product
      const chosenGallery =
        explicitGalleryTemplate ||
        galleryDesignsForProduct[aiGalleryIdx % galleryDesignsForProduct.length] ||
        templates[0];

      if (!explicitGalleryTemplate && galleryDesignsForProduct.length > 0) {
        const nextIdx = (aiGalleryIdx + 1) % galleryDesignsForProduct.length;
        setAiGalleryIdx(nextIdx);
      } else if (explicitGalleryTemplate) {
        const foundIdx = galleryDesignsForProduct.findIndex(
          (g) => g.id === explicitGalleryTemplate.id
        );
        if (foundIdx >= 0) setAiGalleryIdx(foundIdx);
      }

      const cloned = JSON.parse(
        JSON.stringify(chosenGallery)
      ) as DesignTemplate;

      // Sync dimension preset with the chosen gallery design
      const targetPreset =
        DIMENSION_PRESETS.find((d) => d.id === cloned.dimensionId) ||
        currentPreset;
      setCustomWidthMm(targetPreset.widthMm);
      setCustomHeightMm(targetPreset.heightMm);
      setActiveSideId(targetPreset.sides[0]?.id || "front");

      // Optional: if user toggled "Personalize Gallery Layout with My Brand Name", inject their brand text
      if (aiPersonalizeBrand && aiCompany.trim()) {
        const firstTextIdx = cloned.elements.findIndex(
          (el) => el.sideId === "front" && el.type === "text"
        );
        if (firstTextIdx >= 0) {
          cloned.elements[firstTextIdx] = {
            ...cloned.elements[firstTextIdx],
            content: aiCompany.toUpperCase(),
            subContent: aiTagline || cloned.elements[firstTextIdx].subContent,
          };
        }
      }

      const aiSynthesizedDesign: DesignTemplate = {
        ...cloned,
        id: `saved-ai-${studioProduct}-${Date.now()}`,
        nameEn: aiPersonalizeBrand
          ? `AI Gallery: ${aiCompany} (${cloned.categoryTag})`
          : `AI Synthesized: ${cloned.nameEn}`,
        nameMs: aiPersonalizeBrand
          ? `Galeri AI: ${aiCompany} (${cloned.categoryTag})`
          : `Rekaan AI: ${cloned.nameMs}`,
        nameZh: aiPersonalizeBrand
          ? `AI 画廊生成：${aiCompany}`
          : `AI 画廊精选：${cloned.nameZh}`,
        source: "ai",
        aiPromptUsed: `${aiCompany} | ${aiIndustry} | Gallery Base: ${cloned.nameEn} | ${aiLangMode}`,
        createdAt: "2026-10-22 15:40",
      };

      commitDesignChange(aiSynthesizedDesign);
      saveDesignToLibrary(aiSynthesizedDesign);
      setSelectedElementId(aiSynthesizedDesign.elements[0]?.id || null);
      setIsGeneratingAi(false);
      setAiSimStage(null);
      showToast(
        `AI Generated & Loaded "${cloned.nameEn}" from Gallery (Front & Back ready)!`
      );
    }, 850);
  };

  // Price Calculation in MYR (RM) + 6% SST
  const stockMultiplier = stockOptions[selectedStockIdx]?.multiplier || 1.0;
  const qtyFactor =
    studioProduct === "visiting-card"
      ? quantity / 100
      : studioProduct === "brochure"
      ? quantity / 1000
      : studioProduct === "calendar"
      ? quantity / 100
      : quantity;
  const rawSubtotalRm = Number(
    (
      (activeDesign.basePriceRm || 50) *
      stockMultiplier *
      Math.max(1, qtyFactor * 0.65)
    ).toFixed(2)
  );
  const sstRm = Number((rawSubtotalRm * 0.06).toFixed(2));
  const totalWithSstRm = Number((rawSubtotalRm + sstRm).toFixed(2));

  // Render a single canvas side (Interactive Edit, Spread Preview, or Realistic Proof)
  const renderCanvasSide = (sideId: string, interactive: boolean) => {
    const bg =
      activeDesign.backgrounds.find((b) => b.sideId === sideId) ||
      activeDesign.backgrounds[0] || {
        sideId,
        backgroundColor: "#ffffff",
        accentColor: "#2563eb",
        pattern: "none",
      };
    const elements = activeDesign.elements.filter(
      (el) => el.sideId === sideId
    );

    return (
      <div
        ref={interactive ? canvasRef : null}
        onMouseMove={interactive ? handleCanvasMouseMove : undefined}
        onMouseUp={interactive ? handleCanvasMouseUp : undefined}
        onMouseLeave={interactive ? handleCanvasMouseUp : undefined}
        onClick={() => {
          if (interactive) setSelectedElementId(null);
        }}
        style={{
          ...canvasRootStyle,
          backgroundColor: bg.backgroundColor,
          aspectRatio: `${customWidthMm} / ${customHeightMm}`,
          transform:
            interactive && canvasZoom !== 100
              ? `scale(${canvasZoom / 100})`
              : undefined,
          transformOrigin: "top center",
        }}
        className={`theme-fixed relative w-full max-w-[640px] mx-auto rounded-xl overflow-hidden select-none transition-all duration-200 ${
          proofMode
            ? "shadow-[0_28px_60px_-12px_rgba(0,0,0,0.65)] ring-1 ring-white/20 paper-proof-sheen"
            : "shadow-2xl border border-slate-300"
        }`}
      >
        {/* Decorative Batik / Peranakan / Luxury Frame / Geometric Background Overlays & SVG Emblems */}
        <SidePatternLayer pattern={bg.pattern} accentColor={bg.accentColor} />
        <SideGraphicIllustration
          graphic={bg.graphic}
          accentColor={bg.accentColor}
        />

        {/* Smart Apple Keynote Center Alignment Snap Guides while dragging */}
        {interactive && snapGuideX && (
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-fuchsia-500/90 z-40 pointer-events-none shadow-sm">
            <span className="absolute top-2 left-1.5 text-[8px] font-mono bg-fuchsia-600 text-white px-1 rounded">
              CENTER X (50%)
            </span>
          </div>
        )}
        {interactive && snapGuideY && (
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-fuchsia-500/90 z-40 pointer-events-none shadow-sm">
            <span className="absolute left-2 -top-4 text-[8px] font-mono bg-fuchsia-600 text-white px-1 rounded">
              CENTER Y (50%)
            </span>
          </div>
        )}

        {/* Product-Specific Structural Guides */}
        {/* Brochure Fold Lines */}
        {studioProduct === "brochure" && (
          <div className="absolute inset-0 pointer-events-none flex">
            {activeDesign.dimensionId.includes("trifold") ? (
              <>
                <div
                  className={`w-1/3 h-full relative ${
                    proofMode
                      ? "border-r border-black/15 bg-gradient-to-r from-transparent to-black/[0.04]"
                      : "border-r-2 border-dashed border-sky-400/70"
                  }`}
                >
                  {!proofMode && (
                    <span className="absolute top-1 right-1 text-[10px] font-mono bg-sky-900/80 text-sky-100 px-1 rounded">
                      FOLD LINE 1 (99mm)
                    </span>
                  )}
                </div>
                <div
                  className={`w-1/3 h-full relative ${
                    proofMode
                      ? "border-r border-black/15 bg-gradient-to-r from-black/[0.02] to-transparent"
                      : "border-r-2 border-dashed border-sky-400/70"
                  }`}
                >
                  {!proofMode && (
                    <span className="absolute top-1 right-1 text-[10px] font-mono bg-sky-900/80 text-sky-100 px-1 rounded">
                      FOLD LINE 2 (198mm)
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div
                className={`w-1/2 h-full relative ${
                  proofMode
                    ? "border-r border-black/20 bg-gradient-to-r from-transparent to-black/[0.05]"
                    : "border-r-2 border-dashed border-sky-400/70"
                }`}
              >
                {!proofMode && (
                  <span className="absolute top-1 right-1 text-[10px] font-mono bg-sky-900/80 text-sky-100 px-1 rounded">
                    CENTER CREASE FOLD
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Calendar Wire-O Binding Rings at Top */}
        {studioProduct === "calendar" && (
          <div className="absolute top-1.5 inset-x-8 flex justify-between pointer-events-none z-20">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="w-2.5 h-4 rounded-sm bg-gradient-to-b from-amber-300 via-amber-500 to-stone-700 border border-stone-800 shadow"
              />
            ))}
          </div>
        )}

        {/* Banner Brass Eyelets / Grommets */}
        {studioProduct === "banner" && (
          <>
            {[
              "top-2 left-2",
              "top-2 left-1/2 -translate-x-1/2",
              "top-2 right-2",
              "bottom-2 left-2",
              "bottom-2 left-1/2 -translate-x-1/2",
              "bottom-2 right-2",
            ].map((pos, idx) => (
              <div
                key={idx}
                className={`absolute ${pos} w-4 h-4 rounded-full border-4 border-amber-400 bg-slate-900/60 shadow pointer-events-none z-20`}
                title="Brass Eyelet Grommet"
              />
            ))}
          </>
        )}

        {/* 3mm Bleed Line (Red Dashed) & 5mm Safe Margin (Cyan Dashed) — Hidden in Proof Mode */}
        {showBleedGuide && !proofMode && (
          <>
            <div className="absolute inset-1.5 border border-dashed border-rose-500/80 pointer-events-none z-20">
              <span className="absolute -top-0.5 left-1 text-[8px] font-mono bg-rose-600 text-white px-1 rounded-b">
                {currentPreset.bleedMm}mm BLEED TRIM
              </span>
            </div>
            <div className="absolute inset-3.5 border border-dotted border-cyan-400/75 pointer-events-none z-20">
              <span className="absolute bottom-0 right-1 text-[8px] font-mono bg-cyan-900/80 text-cyan-100 px-1 rounded-t">
                SAFE ZONE
              </span>
            </div>
          </>
        )}

        {/* Render Interactive Canvas Elements */}
        {elements.map((el) => {
          const isSelected =
            interactive && !proofMode && selectedElementId === el.id;
          return (
            <div
              key={el.id}
              onMouseDown={(e) =>
                interactive && !proofMode && handleElementMouseDown(e, el)
              }
              onClick={(e) => {
                e.stopPropagation();
                if (interactive && !proofMode) setSelectedElementId(el.id);
              }}
              style={{
                ...elementBoxStyle(el),
                // keep selection handles visible outside the layer box
                overflow: isSelected ? "visible" : "hidden",
              }}
              className={`absolute transition-shadow ${
                interactive && !proofMode ? "cursor-move" : ""
              } ${
                isSelected
                  ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-transparent z-30 shadow-lg"
                  : !proofMode
                  ? "hover:ring-1 hover:ring-blue-400/60 z-10"
                  : "z-10"
              }`}
            >
              <CanvasElementBody el={el} />

              {/* Selection Coordinate Pill & Corner Handles */}
              {isSelected && (
                <>
                  <div className="absolute -top-2.5 -right-2.5 bg-blue-600 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow tabular-nums">
                    X:{el.x}% Y:{el.y}%
                  </div>
                  <span className="absolute -top-1 -left-1 w-2 h-2 rounded-full bg-white border-2 border-blue-600" />
                  <span className="absolute -bottom-1 -left-1 w-2 h-2 rounded-full bg-white border-2 border-blue-600" />
                  <span className="absolute -bottom-1 -right-1 w-2 h-2 rounded-full bg-white border-2 border-blue-600" />
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const storeTemplatesForProduct = [
    ...templates.filter((tp) => tp.product === studioProduct),
    ...savedDesigns.filter(
      (sd) =>
        sd.product === studioProduct &&
        !templates.some((tp) => tp.id === sd.id)
    ),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Studio header */}
      <header className="pt-2 flex flex-col gap-5">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-[13px] font-medium text-slate-500">
            CMYK · 300 DPI · 3 mm bleed
          </p>
          <h1 className="text-[28px] sm:text-[34px] leading-[1.1] font-semibold tracking-tighter text-slate-900">
            {t.studio.title}
          </h1>
          <p className="hidden sm:block text-[15px] text-slate-500">
            {t.studio.subtitle}
          </p>
        </div>

        {/* 4 Product Switcher Tabs */}
        <div role="tablist" aria-label="Product" className="no-scrollbar overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-0.5 bg-slate-900/[0.06] p-1 rounded-full">
          {(
            [
              {
                id: "visiting-card",
                label: t.nav.visitingCard,
                icon: <CreditCard className="w-4 h-4" />,
              },
              {
                id: "brochure",
                label: t.nav.brochure,
                icon: <BookOpen className="w-4 h-4" />,
              },
              {
                id: "calendar",
                label: t.nav.calendar,
                icon: <Calendar className="w-4 h-4" />,
              },
              {
                id: "banner",
                label: t.nav.banner,
                icon: <Flag className="w-4 h-4" />,
              },
            ] as {
              id: ProductCategory;
              label: string;
              icon: React.ReactNode;
            }[]
          ).map((prod) => {
            const isSelectedProd = studioProduct === prod.id;
            return (
              <button
                key={prod.id}
                onClick={() => handleSelectProduct(prod.id)}
                role="tab"
                aria-selected={isSelectedProd}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
                  isSelectedProd
                    ? "bg-elevated text-slate-900 shadow-apple-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span
                  className={isSelectedProd ? "text-blue-600" : "text-slate-400"}
                >
                  {prod.icon}
                </span>
                <span>{prod.label}</span>
              </button>
            );
          })}
        </div>
        </div>
      </header>

      {/* Creation Mode Bar (Store | AI | Blank) + Dimension Calibration + Side Switcher */}
      <div className="bg-white rounded-[22px] p-3 sm:p-4 shadow-apple-sm grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* 3 Modes Segmented Control */}
        <div role="tablist" aria-label="Creation mode" className="lg:col-span-5 flex gap-0.5 bg-slate-900/[0.06] p-1 rounded-full">
          <button
            onClick={() => setStudioMode("store")}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
              studioMode === "store"
                ? "bg-elevated text-slate-900 shadow-apple-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.studio.modeStore}</span>
          </button>

          <button
            onClick={() => setStudioMode("ai")}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
              studioMode === "ai"
                ? "bg-elevated text-purple-700 shadow-apple-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="truncate">{t.studio.modeAi}</span>
          </button>

          <button
            onClick={() => {
              setStudioMode("blank");
              const blank = createBlankDesign(studioProduct);
              commitDesignChange(blank);
              setSelectedElementId(blank.elements[0]?.id || null);
            }}
            className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-all duration-300 ease-spring ${
              studioMode === "blank"
                ? "bg-elevated text-slate-900 shadow-apple-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span className="truncate">{t.studio.modeBlank}</span>
          </button>
        </div>

        {/* Dimension Preset + Custom Width/Height (mm) */}
        <div className="lg:col-span-4 flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[170px]">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              {t.studio.dimensions}
            </label>
            <select
              value={currentPreset.id}
              onChange={(e) => handleSelectDimension(e.target.value)}
              className="w-full mt-0.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
            >
              {productPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <div>
              <label className="text-[11px] font-bold text-slate-400 block">
                W (mm)
              </label>
              <input
                type="number"
                value={customWidthMm}
                onChange={(e) =>
                  setCustomWidthMm(
                    Math.max(30, Number(e.target.value) || 90)
                  )
                }
                className="w-16 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-slate-800 tabular-nums"
              />
            </div>
            <span className="text-slate-400 mt-4">×</span>
            <div>
              <label className="text-[11px] font-bold text-slate-400 block">
                H (mm)
              </label>
              <input
                type="number"
                value={customHeightMm}
                onChange={(e) =>
                  setCustomHeightMm(
                    Math.max(30, Number(e.target.value) || 54)
                  )
                }
                className="w-16 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-slate-800 tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Active Side Switcher (Front / Back / Spread) */}
        <div className="lg:col-span-3 flex flex-col">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            {t.studio.activeSide}
          </label>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="flex-1 flex gap-0.5 p-1 rounded-full bg-slate-900/[0.06] min-w-0">
            {currentPreset.sides.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveSideId(s.id);
                  setSelectedElementId(null);
                }}
                className={`flex-1 px-2.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-300 ease-spring truncate ${
                  activeSideId === s.id
                    ? "bg-elevated text-slate-900 shadow-apple-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {lang === "ms"
                  ? s.labelMs
                  : lang === "zh"
                  ? s.labelZh
                  : s.labelEn}
              </button>
            ))}
            </div>
            <button
              onClick={() => setShowBothSides(!showBothSides)}
              title={t.studio.bothSidesPreview}
              aria-pressed={showBothSides}
              className={`press w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-full transition-colors ${
                showBothSides
                  ? "bg-blue-600 text-white"
                  : "bg-slate-900/[0.06] text-slate-600 hover:text-slate-900"
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Column Pro Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (4 cols): Store Templates OR AI Generator + Layer Toolbox */}
        <div className="lg:col-span-3 space-y-5">
          {studioMode === "store" && (
            <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-blue-600" />
                  <span className="truncate">{t.studio.modeStore}</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
                  {storeTemplatesForProduct.length} Real Designs
                </span>
              </div>

              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {storeTemplatesForProduct.map((tpl) => {
                  const isCurrent = activeDesign.id === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      onClick={() => {
                        const copy = JSON.parse(
                          JSON.stringify(tpl)
                        ) as DesignTemplate;
                        commitDesignChange(copy);
                        const preset =
                          DIMENSION_PRESETS.find(
                            (d) => d.id === copy.dimensionId
                          ) || currentPreset;
                        setCustomWidthMm(preset.widthMm);
                        setCustomHeightMm(preset.heightMm);
                        setActiveSideId(preset.sides[0]?.id || "front");
                        setSelectedElementId(copy.elements[0]?.id || null);
                      }}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                        isCurrent
                          ? "bg-blue-50/90 border-blue-500 ring-2 ring-blue-400/40 shadow-apple-sm"
                          : "bg-slate-50/80 hover:bg-white border-slate-200/90 hover:border-slate-300"
                      }`}
                    >
                      {/* Live Visual Artwork Preview */}
                      <ArtworkThumbnail
                        design={tpl}
                        bothSides
                      />

                      <div className="flex items-start justify-between gap-2 pt-0.5">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-200/90 text-slate-800">
                              {tpl.categoryTag}
                            </span>
                            {tpl.source === "ai" && (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-100 text-purple-800">
                                AI Synthesized
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {lang === "ms"
                              ? tpl.nameMs
                              : lang === "zh"
                              ? tpl.nameZh
                              : tpl.nameEn}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {tpl.finishBadge ||
                              `${tpl.elements.length} layers • ${tpl.backgrounds.length} Sides`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-extrabold text-blue-600 tabular-nums block">
                            RM {tpl.basePriceRm}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-700">
                            {isCurrent ? "Active ✓" : "Load →"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {studioMode === "ai" && (
            <div className="theme-fixed bg-gradient-to-b from-[#1e1b2e] to-slate-900 text-white rounded-[22px] p-5 shadow-apple-lg space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="text-sm font-extrabold">{t.studio.aiTitle}</h3>
                    <p className="text-[11px] text-indigo-200/80">
                      Simulates AI & synthesizes real designs from gallery
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap bg-white/10 text-amber-300">
                  Front + Back AI
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="text-indigo-200 font-semibold block mb-1">
                    {t.studio.aiCompanyLabel}
                  </label>
                  <input
                    type="text"
                    value={aiCompany}
                    onChange={(e) => setAiCompany(e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-indigo-700/80 px-3 py-2 text-white font-semibold"
                  />
                </div>

                <div>
                  <label className="text-indigo-200 font-semibold block mb-1">
                    {t.studio.aiTaglineLabel}
                  </label>
                  <input
                    type="text"
                    value={aiTagline}
                    onChange={(e) => setAiTagline(e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-indigo-700/80 px-3 py-2 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-indigo-200 font-semibold block mb-1">
                      {t.studio.aiIndustryLabel}
                    </label>
                    <select
                      value={aiIndustry}
                      onChange={(e) => setAiIndustry(e.target.value)}
                      className="w-full rounded-xl bg-slate-900/90 border border-indigo-700/80 px-2.5 py-2 text-white"
                    >
                      <option>F&B / Kopitiam & Hospitality</option>
                      <option>FinTech & Corporate KL</option>
                      <option>Medical & Specialist Clinic</option>
                      <option>Real Estate & Property MY</option>
                      <option>Halal Logistics & Manufacturing</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-indigo-200 font-semibold block mb-1">
                      Language Layout
                    </label>
                    <select
                      value={aiLangMode}
                      onChange={(e) => setAiLangMode(e.target.value)}
                      className="w-full rounded-xl bg-slate-900/90 border border-indigo-700/80 px-2.5 py-2 text-white"
                    >
                      <option>Trilingual (BM + EN + 中文)</option>
                      <option>Bahasa Melayu & English</option>
                      <option>English & Chinese (中英双语)</option>
                      <option>English Corporate</option>
                    </select>
                  </div>
                </div>

                {/* Optional toggle: Keep authentic gallery showcase text vs inject custom company name */}
                <label className="flex items-center gap-2 pt-1 cursor-pointer select-none text-[11px] text-indigo-200">
                  <input
                    type="checkbox"
                    checked={aiPersonalizeBrand}
                    onChange={(e) => setAiPersonalizeBrand(e.target.checked)}
                    className="rounded border-indigo-500 text-amber-400 focus:ring-amber-400"
                  />
                  <span>
                    Replace gallery headline with my custom company name above
                  </span>
                </label>

                {/* Multi-step AI Simulation Status Banner */}
                {isGeneratingAi && aiSimStage && (
                  <div className="p-3 rounded-xl bg-indigo-900/80 border border-amber-400/50 text-[11px] text-amber-200 flex items-center gap-2.5 animate-pulse">
                    <RefreshCw className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                    <span className="font-semibold">{aiSimStage}</span>
                  </div>
                )}

                <button
                  onClick={() => handleGenerateAiDesign()}
                  disabled={isGeneratingAi}
                  className="press w-full mt-1 py-3 px-4 rounded-full bg-white hover:bg-slate-100 text-slate-900 font-medium text-[15px] flex items-center justify-center gap-2"
                >
                  {isGeneratingAi ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{t.studio.aiGenerating}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      <span>
                        Simulate AI & Show Next Gallery Design (
                        {(aiGalleryIdx % galleryDesignsForProduct.length) + 1}/
                        {galleryDesignsForProduct.length})
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* Curated AI Design Gallery Showcase (Click any design to simulate & load onto canvas) */}
              <div className="pt-3 border-t border-indigo-800/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    CURATED AI DESIGN GALLERY ({galleryDesignsForProduct.length}{" "}
                    REAL DESIGNS)
                  </span>
                  <span className="text-[11px] text-indigo-300">
                    Click to simulate
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {galleryDesignsForProduct.map((gTpl, idx) => {
                    const isLoaded =
                      activeDesign.id === gTpl.id ||
                      activeDesign.nameEn.includes(gTpl.nameEn);
                    return (
                      <div
                        key={gTpl.id}
                        onClick={() => handleGenerateAiDesign(gTpl)}
                        className={`p-2.5 rounded-2xl border transition cursor-pointer space-y-2 ${
                          isLoaded
                            ? "bg-white/15 border-amber-400 ring-1 ring-amber-400"
                            : "bg-slate-900/75 hover:bg-slate-900 border-indigo-800/80 hover:border-indigo-500"
                        }`}
                      >
                        <ArtworkThumbnail
                          design={gTpl}
                          bothSides
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              AI GALLERY #{idx + 1} • {gTpl.categoryTag}
                            </span>
                            <p className="text-[11px] font-bold text-white truncate">
                              {lang === "ms"
                                ? gTpl.nameMs
                                : lang === "zh"
                                ? gTpl.nameZh
                                : gTpl.nameEn}
                            </p>
                          </div>
                          <span className="px-2 py-1 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold shrink-0">
                            {isLoaded ? "Active ✓" : "Simulate AI →"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Interactive Toolbox: Add Layers & Background Motif to Active Canvas Side */}
          <div className="bg-white rounded-[22px] p-5 shadow-apple-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Add Layers ({activeSideId.toUpperCase()})</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Click to insert
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => addCanvasElement("text")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <Type className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{t.studio.addText}</span>
              </button>

              <button
                onClick={() => addCanvasElement("badge")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">{t.studio.addBadge}</span>
              </button>

              <button
                onClick={() => addCanvasElement("qr")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <QrCode className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{t.studio.addQr}</span>
              </button>

              <button
                onClick={() => addCanvasElement("shape")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <Square className="w-4 h-4 text-purple-600 shrink-0" />
                <span className="truncate">{t.studio.addShape}</span>
              </button>

              <button
                onClick={() => addCanvasElement("calendar-grid")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <CalendarDays className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="truncate">{t.studio.addCalendarGrid}</span>
              </button>

              <button
                onClick={() => addCanvasElement("contact-block")}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-xs font-bold transition"
              >
                <MapPin className="w-4 h-4 text-teal-600 shrink-0" />
                <span className="truncate">{t.studio.addContactBlock}</span>
              </button>

              <button
                onClick={() => setShowPhotoPicker((v) => !v)}
                aria-expanded={showPhotoPicker}
                className={`col-span-2 flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition ${
                  showPhotoPicker
                    ? "bg-blue-50 text-blue-700 border-blue-300"
                    : "bg-slate-50 hover:bg-blue-50/70 text-slate-700 hover:text-blue-700 border-slate-200/80 hover:border-blue-300"
                }`}
              >
                <ImageIcon className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="truncate">{t.studio.addPhoto}</span>
              </button>
            </div>

            {/* Free Photo Library */}
            {showPhotoPicker && (
              <div className="space-y-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="flex gap-1 overflow-x-auto pb-1 -mx-0.5 px-0.5">
                  {(["All", ...IMAGE_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setPhotoCategory(cat)}
                      className={`press shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        photoCategory === cat
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5 max-h-[260px] overflow-y-auto pr-0.5">
                  {IMAGE_LIBRARY.filter(
                    (img) => photoCategory === "All" || img.category === photoCategory
                  ).map((img) => (
                    <button
                      key={img.id}
                      onClick={() => placePhoto(img.src)}
                      title={img.alt}
                      className="press relative aspect-[4/3] rounded-lg overflow-hidden ring-1 ring-black/5 hover:ring-2 hover:ring-blue-500 transition"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.thumb}
                        alt={img.alt}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                <p className="text-[10.5px] text-slate-500 leading-snug">
                  {selectedElement?.type === "image"
                    ? "Click a photo to replace the selected one."
                    : "Click a photo to add it to this side."}{" "}
                  {t.studio.freePhotos}
                </p>
              </div>
            )}

            {/* Canvas Side Background, Pattern & Vector Emblem Selector */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <label className="text-[11px] font-bold text-slate-600 block">
                {t.studio.canvasTheme} ({activeSideId.toUpperCase()})
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={currentSideBg.backgroundColor}
                  onChange={(e) =>
                    updateCurrentSideBg({ backgroundColor: e.target.value })
                  }
                  className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 shrink-0"
                  title="Background Color"
                />
                <input
                  type="color"
                  value={currentSideBg.accentColor}
                  onChange={(e) =>
                    updateCurrentSideBg({ accentColor: e.target.value })
                  }
                  className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 shrink-0"
                  title="Accent Pattern Color"
                />
                <select
                  value={currentSideBg.pattern}
                  onChange={(e) =>
                    updateCurrentSideBg({
                      pattern: e.target.value as SideBackground["pattern"],
                    })
                  }
                  className="flex-1 min-w-0 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-slate-800"
                >
                  <option value="none">Solid Clean Background</option>
                  <option value="batik-corner">
                    Malaysian Batik Corner Rings
                  </option>
                  <option value="peranakan-tile">
                    Penang Peranakan Tile Border
                  </option>
                  <option value="luxury-frame">
                    Royal Double Gold Luxury Frame
                  </option>
                  <option value="skyline-glow">
                    KLCC Radial Spotlight Glow
                  </option>
                  <option value="geometric-grid">
                    KLCC Geometric Dot Grid
                  </option>
                  <option value="diagonal-gold">
                    Executive Diagonal Ribbon
                  </option>
                  <option value="corporate-wave">Corporate Footer Bar</option>
                  <option value="festive-arch">Festive Border Frame</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                  Vector Crest:
                </span>
                <select
                  value={currentSideBg.graphic || "none"}
                  onChange={(e) =>
                    updateCurrentSideBg({
                      graphic: e.target.value as SideBackground["graphic"],
                    })
                  }
                  className="flex-1 min-w-0 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-800"
                >
                  <option value="none">No Vector Emblem</option>
                  <option value="coffee-crest">
                    Specialty Kopitiam Coffee Crest
                  </option>
                  <option value="klcc-skyline">
                    KLCC Twin Towers Skyline
                  </option>
                  <option value="peranakan-floral">
                    Nyonya Peranakan Floral Medallion
                  </option>
                  <option value="legal-scales">
                    Advocates & Solicitors Scales
                  </option>
                  <option value="medical-cross">
                    Specialist Medical Cross Emblem
                  </option>
                  <option value="property-monogram">
                    Luxury Property Pavilion Crest
                  </option>
                  <option value="promo-burst">
                    Mega Sale Starburst Seal
                  </option>
                  <option value="ketupat-festive">
                    Woven Ketupat Aidilfitri Ornament
                  </option>
                  <option value="tech-cube">
                    Isometric 3D FinTech Cube
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* CENTER COLUMN (5 cols): Interactive Dimension-Calibrated Canvas & Pre-Press Preflight */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-[22px] p-4 sm:p-5 shadow-apple-sm space-y-3.5">
            {/* Canvas Top Pro Toolbar: Undo/Redo, Zoom, Bleed, Grid, Proof Lightbox */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              {/* Left: Undo / Redo & Millimeter Badge */}
              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200/80">
                  <button
                    onClick={handleUndo}
                    disabled={historyIdx <= 0}
                    title="Undo (Step Backward)"
                    className="p-1.5 rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 transition"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleRedo}
                    disabled={historyIdx >= history.length - 1}
                    title="Redo (Step Forward)"
                    className="p-1.5 rounded-lg text-slate-700 hover:bg-white disabled:opacity-35 transition"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200/70 tabular-nums">
                  <Ruler className="w-3.5 h-3.5 text-blue-600" />
                  {customWidthMm}×{customHeightMm}mm
                </span>
              </div>

              {/* Right: Bleed, Grid, Zoom & Realistic Print Proof Mode */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setShowBleedGuide(!showBleedGuide)}
                  disabled={proofMode}
                  className={`press inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                    showBleedGuide && !proofMode
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-slate-50 text-slate-500 border-slate-200 opacity-60"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t.studio.bleedGuide}</span>
                </button>

                <button
                  onClick={() => setShowGridLines(!showGridLines)}
                  disabled={proofMode}
                  className={`press inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                    showGridLines && !proofMode
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : "bg-slate-50 text-slate-500 border-slate-200 opacity-60"
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{t.studio.gridLines}</span>
                </button>

                <button
                  onClick={() => setProofMode(!proofMode)}
                  className={`press inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                    proofMode
                      ? "bg-slate-900 text-slate-50 border-slate-900 shadow-sm"
                      : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <Sparkle className="w-3.5 h-3.5" />
                  <span>{proofMode ? "Exit Proof" : "Print Proof"}</span>
                </button>

                <button
                  onClick={() => setShow3D(true)}
                  className="press inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>3D Preview</span>
                </button>
              </div>
            </div>

            {/* Rulers + Interactive Canvas Stage */}
            {!showBothSides ? (
              <div
                className={`p-5 rounded-2xl border transition-colors duration-200 relative overflow-hidden ${
                  proofMode
                    ? "theme-fixed canvas-dark-stage border-slate-800 py-8"
                    : showGridLines
                    ? "canvas-grid-bg border-slate-200/90"
                    : "bg-slate-100 border-slate-200"
                }`}
              >
                {/* Top Horizontal Millimeter Ruler (in Edit Mode) */}
                {showGridLines && !proofMode && (
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-2 px-1 tabular-nums">
                    <span>0mm</span>
                    <span>{Math.round(customWidthMm * 0.25)}mm</span>
                    <span>{Math.round(customWidthMm * 0.5)}mm</span>
                    <span>{Math.round(customWidthMm * 0.75)}mm</span>
                    <span>{customWidthMm}mm</span>
                  </div>
                )}

                {/* Proof Mode Header Pill */}
                {proofMode && (
                  <div className="flex items-center justify-between text-[11px] text-slate-300 mb-3 px-1">
                    <span className="font-bold text-slate-400 uppercase tracking-wider">
                      REALISTIC PRINT PROOF • {activeSideId.toUpperCase()}
                    </span>
                    <span className="text-slate-400">
                      {stockOptions[selectedStockIdx]?.label}
                    </span>
                  </div>
                )}

                {renderCanvasSide(activeSideId, true)}

                {/* Canvas Footer Controls: Zoom & Layer Counter */}
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                    proofMode ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  <span>
                    {proofMode
                      ? `Simulating ${selectedFinishing} on ${stockOptions[selectedStockIdx]?.label}`
                      : "Drag layers on canvas (snaps to 50% center) or use Inspector."}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        setCanvasZoom((z) => Math.max(80, z - 10))
                      }
                      className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 shadow-xs"
                      title="Zoom Out"
                    >
                      <ZoomOut className="w-3 h-3" />
                    </button>
                    <span className="font-mono font-bold text-[11px] tabular-nums px-1">
                      {canvasZoom}%
                    </span>
                    <button
                      onClick={() =>
                        setCanvasZoom((z) => Math.min(115, z + 10))
                      }
                      className="p-1 rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 shadow-xs"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Side-by-side: the active side is editable, click the other to switch */
              <div
                className={`grid gap-3 p-3 rounded-2xl border ${
                  proofMode
                    ? "theme-fixed canvas-dark-stage border-slate-800"
                    : "canvas-grid-bg border-slate-200"
                } ${
                  currentPreset.widthMm / currentPreset.heightMm > 1.6 &&
                  studioProduct !== "visiting-card"
                    ? "grid-cols-1"
                    : "sm:grid-cols-2"
                }`}
              >
                {currentPreset.sides.map((s) => {
                  const isActive = s.id === activeSideId;
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        if (!isActive) {
                          setActiveSideId(s.id);
                          setSelectedElementId(null);
                        }
                      }}
                      className={`space-y-2 p-2.5 rounded-2xl border transition ${
                        isActive
                          ? "bg-white/90 border-blue-400 ring-2 ring-blue-400/30"
                          : "bg-white/60 border-slate-200/80 cursor-pointer hover:bg-white/80"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800 uppercase truncate">
                          {lang === "ms"
                            ? s.labelMs
                            : lang === "zh"
                            ? s.labelZh
                            : s.labelEn}
                        </span>
                        <span
                          className={`shrink-0 text-[11px] font-bold ${
                            isActive ? "text-blue-600" : "text-slate-400"
                          }`}
                        >
                          {isActive ? "Editing" : "Click to edit"}
                        </span>
                      </div>
                      <div className={isActive ? "" : "pointer-events-none"}>
                        {renderCanvasSide(s.id, isActive)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Google UX Best Practice: Real-Time Pre-Press Preflight Verification Strip */}
            <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  CMYK 300 DPI
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  +{currentPreset.bleedMm}mm Bleed
                </span>
                {layersNearTrimEdge.length === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Safe Margin OK
                  </span>
                ) : (
                  <button
                    onClick={autoFitSafeZone}
                    className="press inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-[11px] transition"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    <span>
                      {layersNearTrimEdge.length} Layer Near Trim — Auto-Fit Safe
                      Zone
                    </span>
                  </button>
                )}
              </div>

              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {sideElements.length} Layers Active
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (3 cols): Layer List + Inspector + Print Specs & Order Submission */}
        <div className="lg:col-span-3 space-y-5">
          {/* Layer Inspector + Quick Alignment */}
          <div className="bg-white rounded-[22px] p-4 sm:p-5 shadow-apple-sm space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                {t.studio.inspectorTitle}
              </h3>
              {selectedElement && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={duplicateSelectedElement}
                    title={t.studio.duplicateElement}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={deleteSelectedElement}
                    title={t.studio.deleteElement}
                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Quick Layer Selector Pills on Active Side */}
            {sideElements.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {sideElements.map((el, idx) => (
                  <button
                    key={el.id}
                    onClick={() => setSelectedElementId(el.id)}
                    className={`press px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition ${
                      selectedElementId === el.id
                        ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    #{idx + 1} {el.type.toUpperCase()}
                  </button>
                ))}
              </div>
            )}

            {selectedElement ? (
              <div className="space-y-3 text-xs">
                {/* 1-Click Apple Keynote Alignment Bar */}
                <div>
                  <label className="font-bold text-slate-500 text-[11px] uppercase tracking-wider block mb-1">
                    Quick Canvas Alignment
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                    <button
                      onClick={() => alignSelectedElement("left")}
                      title="Align Left Safe Margin"
                      className="py-1.5 rounded-lg hover:bg-white text-slate-700 flex items-center justify-center transition"
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => alignSelectedElement("center-h")}
                      title="Center Horizontally (50%)"
                      className="py-1.5 rounded-lg hover:bg-white text-slate-700 flex items-center justify-center transition"
                    >
                      <AlignCenter className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => alignSelectedElement("right")}
                      title="Align Right Safe Margin"
                      className="py-1.5 rounded-lg hover:bg-white text-slate-700 flex items-center justify-center transition"
                    >
                      <AlignRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => alignSelectedElement("center-v")}
                      title="Center Vertically (50%)"
                      className="py-1.5 rounded-lg hover:bg-white text-slate-700 flex items-center justify-center transition"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Layer order */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => moveSelectedLayer("front")}
                    className="press inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold transition"
                  >
                    <BringToFront className="w-3.5 h-3.5" />
                    Bring to front
                  </button>
                  <button
                    onClick={() => moveSelectedLayer("back")}
                    className="press inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold transition"
                  >
                    <SendToBack className="w-3.5 h-3.5" />
                    Send to back
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">
                      Height (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={selectedElement.height}
                      onChange={(e) =>
                        updateElement(
                          selectedElement.id,
                          { height: Number(e.target.value) || 10 },
                          true
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">
                      Opacity
                    </label>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={selectedElement.opacity ?? 1}
                      onChange={(e) =>
                        updateElement(
                          selectedElement.id,
                          { opacity: Number(e.target.value) },
                          false
                        )
                      }
                      className="w-full mt-2 accent-blue-600"
                    />
                  </div>
                </div>

                {selectedElement.type === "image" ? (
                  <>
                    <div>
                      <label className="font-bold text-slate-600 block mb-1">
                        Replace photo
                      </label>
                      <div className="grid grid-cols-4 gap-1 max-h-[148px] overflow-y-auto pr-0.5">
                        {IMAGE_LIBRARY.map((img) => (
                          <button
                            key={img.id}
                            onClick={() => placePhoto(img.src)}
                            title={img.alt}
                            className={`press aspect-square rounded-md overflow-hidden transition ${
                              selectedElement.imageSrc === img.src
                                ? "ring-2 ring-blue-600"
                                : "ring-1 ring-black/5 hover:ring-blue-400"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.thumb}
                              alt={img.alt}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          Fit
                        </label>
                        <select
                          value={selectedElement.imageFit || "cover"}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                imageFit: e.target.value as "cover" | "contain",
                              },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2 py-1.5 bg-white"
                        >
                          <option value="cover">Fill frame</option>
                          <option value="contain">Show whole photo</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          Corners
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={selectedElement.borderRadius || 0}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              { borderRadius: Number(e.target.value) || 0 },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {selectedElement.type === "calendar-grid" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-bold text-slate-600 block mb-1">
                            Month (2027)
                          </label>
                          <select
                            value={selectedElement.calendarMonth ?? 0}
                            onChange={(e) =>
                              updateElement(
                                selectedElement.id,
                                { calendarMonth: Number(e.target.value) },
                                true
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2 py-1.5 bg-white"
                          >
                            {MONTH_NAMES_EN.map((m, i) => (
                              <option key={m} value={i}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="font-bold text-slate-600 block mb-1">
                            Layout
                          </label>
                          <select
                            value={selectedElement.calendarVariant || "month"}
                            onChange={(e) =>
                              updateElement(
                                selectedElement.id,
                                {
                                  calendarVariant: e.target
                                    .value as CanvasElement["calendarVariant"],
                                },
                                true
                              )
                            }
                            className="w-full rounded-xl border border-slate-200 px-2 py-1.5 bg-white"
                          >
                            <option value="month">Full month</option>
                            <option value="three-month">3 months</option>
                            <option value="year">Whole year</option>
                          </select>
                        </div>
                        <div className="col-span-2 flex items-center gap-2">
                          <input
                            type="color"
                            value={selectedElement.accentColor || "#dc2626"}
                            onChange={(e) =>
                              updateElement(
                                selectedElement.id,
                                { accentColor: e.target.value },
                                true
                              )
                            }
                            className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer"
                          />
                          <span className="text-[11px] text-slate-500">
                            Sundays & public holidays colour
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          Typeface
                        </label>
                        <select
                          value={selectedElement.fontFamily}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              { fontFamily: e.target.value },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2 py-1.5 bg-white"
                        >
                          <option value="sans-serif">Inter (Sans)</option>
                          <option value="serif">Cormorant (Serif)</option>
                          <option value="monospace">Mono</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          Weight
                        </label>
                        <select
                          value={selectedElement.fontWeight}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                fontWeight: e.target
                                  .value as CanvasElement["fontWeight"],
                              },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2 py-1.5 bg-white"
                        >
                          <option value="light">Light</option>
                          <option value="normal">Regular</option>
                          <option value="medium">Medium</option>
                          <option value="semibold">Semibold</option>
                          <option value="bold">Bold</option>
                          <option value="extrabold">Extra bold</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-600 block mb-1">
                        {t.studio.elementContent}
                      </label>
                      <input
                        type="text"
                        value={selectedElement.content}
                        onChange={(e) =>
                          updateElement(
                            selectedElement.id,
                            { content: e.target.value },
                            false
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 font-semibold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-600 block mb-1">
                        {t.studio.subContent}
                      </label>
                      <textarea
                        rows={2}
                        value={selectedElement.subContent || ""}
                        onChange={(e) =>
                          updateElement(
                            selectedElement.id,
                            { subContent: e.target.value },
                            false
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-slate-700"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          {t.studio.fontSize}
                        </label>
                        <input
                          type="number"
                          min={6}
                          max={160}
                          value={selectedElement.fontSize}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                fontSize: Number(e.target.value) || 14,
                              },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          Width (%)
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={95}
                          value={selectedElement.width}
                          onChange={(e) =>
                            updateElement(
                              selectedElement.id,
                              {
                                width: Number(e.target.value) || 40,
                              },
                              true
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          {t.studio.textColor}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={selectedElement.color}
                            onChange={(e) =>
                              updateElement(
                                selectedElement.id,
                                { color: e.target.value },
                                true
                              )
                            }
                            className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer"
                          />
                          <span className="font-mono text-[11px] text-slate-500">
                            {selectedElement.color}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-600 block mb-1">
                          {t.studio.bgColor}
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={
                              /^#[0-9a-f]{6}$/i.test(selectedElement.backgroundColor || "")
                                ? selectedElement.backgroundColor
                                : "#ffffff"
                            }
                            onChange={(e) =>
                              updateElement(
                                selectedElement.id,
                                {
                                  backgroundColor: e.target.value,
                                },
                                true
                              )
                            }
                            className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer"
                          />
                          <button
                            onClick={() =>
                              updateElement(
                                selectedElement.id,
                                {
                                  backgroundColor: undefined,
                                },
                                true
                              )
                            }
                            className="text-[11px] font-semibold text-blue-600 hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">
                Select any layer above or click directly on the canvas to
                customize typography, alignment, and colors.
              </p>
            )}
          </div>

          {/* Malaysian Print Order Configuration & Live MYR Pricing */}
          <div className="theme-fixed bg-slate-900 text-white rounded-[22px] p-5 sm:p-6 shadow-apple-xl space-y-4">
            <div>
              <span className="text-[13px] font-medium text-slate-400">
                Specification & instant quote
              </span>
              <input
                type="text"
                value={activeDesign.nameEn}
                onChange={(e) =>
                  setActiveDesign((prev) => ({
                    ...prev,
                    nameEn: e.target.value,
                  }))
                }
                className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-50"
              />
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  {t.studio.paperStock}
                </label>
                <select
                  value={selectedStockIdx}
                  onChange={(e) => setSelectedStockIdx(Number(e.target.value))}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 text-slate-50"
                >
                  {stockOptions.map((st, idx) => (
                    <option key={idx} value={idx}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  {t.studio.finishing}
                </label>
                <select
                  value={selectedFinishing}
                  onChange={(e) => setSelectedFinishing(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 text-slate-50"
                >
                  {finishingOptions.map((fin, idx) => (
                    <option key={idx} value={fin}>
                      {fin}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">
                    {t.studio.quantity}
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-2 text-slate-50 font-bold tabular-nums"
                  >
                    {studioProduct === "banner" ? (
                      <>
                        <option value={1}>1 unit</option>
                        <option value={2}>2 units</option>
                        <option value={4}>4 units</option>
                        <option value={10}>10 units</option>
                        <option value={25}>25 units</option>
                      </>
                    ) : (
                      <>
                        <option value={100}>100 pcs</option>
                        <option value={200}>200 pcs</option>
                        <option value={500}>500 pcs</option>
                        <option value={1000}>1,000 pcs</option>
                        <option value={3000}>3,000 pcs</option>
                        <option value={5000}>5,000 pcs</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1">
                    Courier / Delivery
                  </label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2 py-2 text-slate-50"
                  >
                    <option>Lalamove Same-Day Express (Klang Valley)</option>
                    <option>PosLaju Corporate Malaysia</option>
                    <option>GDEX Nationwide Courier</option>
                    <option>Self-Pickup (Shah Alam Press Hub)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Transparent MYR Price Breakdown Card */}
            <div className="bg-slate-900/90 rounded-2xl p-3.5 border border-white/10 space-y-2">
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>Print Subtotal ({quantity} qty)</span>
                <span>RM {rawSubtotalRm.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>Malaysia SST (6%)</span>
                <span>RM {sstRm.toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block">
                    {t.studio.estimatedTotal}
                  </span>
                  <span className="block text-[26px] leading-tight font-semibold tracking-tight text-white tabular-nums whitespace-nowrap">
                    RM {totalWithSstRm.toFixed(2)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 bg-emerald-400/10 px-2.5 py-1 rounded-full whitespace-nowrap">
                  <CheckCircle2 className="w-3 h-3" />
                  300 DPI Ready
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => saveDesignToLibrary(activeDesign)}
                className="press w-full py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/15 text-white font-medium text-[13px] flex items-center justify-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>{t.studio.saveDesignBtn}</span>
              </button>

              <button
                onClick={() => {
                  saveDesignToLibrary(activeDesign);
                  createOrderFromDesign({
                    product: studioProduct,
                    design: activeDesign,
                    dimensionLabel: `${customWidthMm}mm × ${customHeightMm}mm (${currentPreset.sides.length} Sides)`,
                    paperStock: stockOptions[selectedStockIdx].label,
                    finishing: selectedFinishing,
                    quantity,
                    totalRm: totalWithSstRm,
                    deliveryMethod,
                  });
                  setActiveView("customer-portal");
                }}
                className="press w-full py-3 px-4 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-medium text-[15px] flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t.studio.submitOrderBtn}</span>
              </button>

              {/* Designer -> Admin Review Shortcut */}
              <button
                onClick={() => {
                  submitDesignForAdminReview({
                    title: `${activeDesign.nameEn} (${customWidthMm}×${customHeightMm}mm)`,
                    clientName:
                      role === "customer"
                        ? "Ahmad Faiz (Kopi Kita Sdn Bhd)"
                        : "Corporate Client MY",
                    product: studioProduct,
                    dimensionLabel: `${customWidthMm}mm × ${customHeightMm}mm`,
                    designerName: "Jason Tan (Pre-Press DTP)",
                    cmykVerified: true,
                    bleedVerified: showBleedGuide,
                    dpiResolution: 300,
                    notes: `Prepared ${currentPreset.sides.length}-side layout on ${stockOptions[selectedStockIdx].label} with ${selectedFinishing}. Ready for Admin sign-off.`,
                    designSnapshot: activeDesign,
                  });
                }}
                className="press w-full py-2 px-3 rounded-full text-blue-300 hover:text-blue-200 hover:bg-white/5 font-medium text-[13px] flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.studio.sendAdminReviewBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {show3D && (
        <Design3DModal
          design={activeDesign}
          title={lang === "ms" ? activeDesign.nameMs : lang === "zh" ? activeDesign.nameZh : activeDesign.nameEn}
          onClose={() => setShow3D(false)}
        />
      )}
    </div>
  );
};
