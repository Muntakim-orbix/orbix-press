// TODO(phase-0): narrow this legacy lookup when the component is refactored.
import { CanvasElement, DesignTemplate } from "@/types/press";
import { photo } from "./imageLibrary";

// ============================================================================
// 16 STORE DESIGNS — MODERN MINIMAL (4 PER CATEGORY)
// Layer coordinates are percentages of the trimmed artwork; font sizes are px
// on a 640px-wide canvas (see CanvasElementView). Photos come from the free
// Unsplash library in imageLibrary.ts.
// ============================================================================

type Props = Partial<CanvasElement>;
type Side = "front" | "back";

/** Small layer factory so each template reads like a layout spec. */
const layers = (prefix: string) => {
  let i = 0;
  const base = (
    sideId: Side,
    type: CanvasElement["type"],
    x: number,
    y: number,
    width: number,
    height: number,
    p: Props
  ): CanvasElement => ({
    id: `${prefix}-${++i}`,
    sideId,
    type,
    x,
    y,
    width,
    height,
    content: "",
    fontSize: 11,
    fontFamily: "sans-serif",
    fontWeight: "normal",
    color: "#111111",
    ...p,
  });

  return {
    /** Headline / name — the layer the AI generator personalises first */
    heading: (s: Side, x: number, y: number, w: number, content: string, p: Props = {}) =>
      base(s, "text", x, y, w, 5, { content, ...p }),
    /** Body copy, contact lines, lists */
    body: (s: Side, x: number, y: number, w: number, content: string, p: Props = {}) =>
      base(s, "contact-block", x, y, w, 4, { content, ...p }),
    /** Small tracked caps label */
    label: (s: Side, x: number, y: number, w: number, content: string, color: string, p: Props = {}) =>
      base(s, "badge", x, y, w, 3, {
        content,
        color,
        fontSize: 8,
        fontWeight: "semibold",
        letterSpacing: 0.26,
        ...p,
      }),
    photo: (s: Side, x: number, y: number, w: number, h: number, id: string, p: Props = {}) =>
      base(s, "image", x, y, w, h, { imageSrc: photo(id), ...p }),
    /** Colour block, overlay or button (any CSS background) */
    block: (s: Side, x: number, y: number, w: number, h: number, background: string, p: Props = {}) =>
      base(s, "shape", x, y, w, h, { backgroundColor: background, ...p }),
    rule: (s: Side, x: number, y: number, w: number, h: number, color: string) =>
      base(s, "divider", x, y, w, h, { color }),
    qr: (s: Side, x: number, y: number, w: number, h: number, content: string, color: string, p: Props = {}) =>
      base(s, "qr", x, y, w, h, { content, color, ...p }),
    calendar: (s: Side, x: number, y: number, w: number, h: number, month: number, p: Props = {}) =>
      base(s, "calendar-grid", x, y, w, h, { calendarMonth: month, calendarYear: 2027, ...p }),
  };
};

// Brochure panel grid (A4 roll fold): content columns with a 4% gutter
const P1 = 4;
const P2 = 37.33;
const P3 = 70.67;
const PW = 25.3;
const THIRD = 33.333;

// ----------------------------------------------------------------------------
// 1. VISITING CARDS
// ----------------------------------------------------------------------------
const vcKopi = (() => {
  const L = layers("vc-kopi");
  const ink = "#1C1714";
  const copper = "#9A6434";
  const muted = "#7A6F66";
  const cream = "#F4EFE6";
  return [
    L.photo("front", 0, 0, 42, 100, "coffee-beans"),
    L.heading("front", 50, 13, 44, "KOPI KITA ROASTERY", {
      fontSize: 8.5,
      fontWeight: "bold",
      letterSpacing: 0.3,
      color: copper,
    }),
    L.body("front", 50, 31, 46, "Ahmad Faiz Razak", {
      fontFamily: "serif",
      fontSize: 30,
      fontWeight: "semibold",
      color: ink,
      lineHeight: 1.05,
    }),
    L.body("front", 50, 43, 46, "Managing Director & Head Roaster", { fontSize: 10.5, color: muted }),
    L.rule("front", 50, 57, 7, 0.6, copper),
    L.body("front", 50, 63, 46, "+60 12 388 9420\nfaiz@kopikita.com.my", {
      fontSize: 11,
      color: ink,
      lineHeight: 1.55,
      subContent: "28 Jalan Telawi 3, Bangsar\n59100 Kuala Lumpur",
      subFontSize: 9.5,
      subColor: muted,
    }),

    L.heading("back", 10, 30, 80, "Kopi Kita", {
      fontFamily: "serif",
      fontSize: 50,
      fontWeight: "medium",
      color: cream,
      textAlign: "center",
      lineHeight: 1,
    }),
    L.rule("back", 46.5, 52, 7, 0.6, "#C08A4F"),
    L.label("back", 10, 58, 80, "ARTISAN ROASTERY  ·  BANGSAR  ·  EST. 2019", "#C08A4F", {
      fontSize: 8.5,
      textAlign: "center",
      letterSpacing: 0.3,
    }),
    L.qr("back", 86, 70, 8, 14, "https://kopikita.com.my", cream),
    L.body("back", 6, 84, 40, "kopikita.com.my", { fontSize: 9.5, color: "#8C8178" }),
  ];
})();

const vcBintang = (() => {
  const L = layers("vc-bintang");
  const ink = "#0B0F14";
  const green = "#0E9F6E";
  const grey = "#6B7280";
  return [
    L.block("front", 6, 11, 2.2, 3.7, green),
    L.heading("front", 9.8, 10.2, 40, "bintang tech", {
      fontSize: 15,
      fontWeight: "bold",
      letterSpacing: -0.02,
      color: ink,
    }),
    L.label("front", 54, 11, 40, "KLCC  ·  KUALA LUMPUR", "#9CA3AF", { textAlign: "right" }),
    L.body("front", 6, 50, 60, "Nurul Aisyah Hamzah", {
      fontSize: 22,
      fontWeight: "semibold",
      letterSpacing: -0.02,
      color: ink,
    }),
    L.body("front", 6, 59.5, 60, "Head of Cloud Engineering", { fontSize: 10.5, color: grey }),
    L.rule("front", 6, 74, 88, 0.4, "#E5E7EB"),
    L.body("front", 6, 79, 28, "+60 3 2148 9900", { fontSize: 9.5, color: ink }),
    L.body("front", 36, 79, 32, "aisyah@bintangtech.my", { fontSize: 9.5, color: ink }),
    L.body("front", 70, 79, 24, "bintangtech.my", {
      fontSize: 9.5,
      fontWeight: "semibold",
      color: green,
      textAlign: "right",
    }),

    L.photo("back", 0, 0, 100, 100, "curved-architecture"),
    L.block(
      "back",
      0,
      0,
      100,
      100,
      "linear-gradient(90deg, rgba(11,15,20,0.9) 0%, rgba(11,15,20,0.55) 55%, rgba(11,15,20,0) 100%)"
    ),
    L.heading("back", 7, 36, 60, "Building Malaysia's\ncloud backbone.", {
      fontSize: 24,
      fontWeight: "semibold",
      letterSpacing: -0.02,
      lineHeight: 1.12,
      color: "#FFFFFF",
    }),
    L.label("back", 7, 80, 60, "BINTANG TECH SOLUTIONS SDN BHD", "#6EE7B7"),
  ];
})();

const vcStraits = (() => {
  const L = layers("vc-straits");
  const teal = "#0F5257";
  const ink = "#1F2A2C";
  const sand = "#E8C9A0";
  return [
    L.photo("front", 0, 0, 100, 56, "hotel-bedroom"),
    L.heading("front", 8, 63, 60, "THE STRAITS  ·  PENANG", {
      fontSize: 9,
      fontWeight: "semibold",
      letterSpacing: 0.28,
      color: teal,
    }),
    L.body("front", 8, 68, 84, "Tan Mei Ling", {
      fontFamily: "serif",
      fontSize: 34,
      fontWeight: "medium",
      color: ink,
    }),
    L.body("front", 8, 76.5, 84, "Director of Guest Experience", { fontSize: 11, color: "#6B7280" }),
    L.body("front", 8, 86, 46, "+60 4 261 8800\nmeiling@thestraits.my", {
      fontSize: 9.5,
      color: ink,
      lineHeight: 1.5,
    }),
    L.body("front", 52, 86, 40, "36 Lebuh Armenian\nGeorge Town, Penang", {
      fontSize: 9.5,
      color: "#6B7280",
      lineHeight: 1.5,
      textAlign: "right",
    }),

    L.block("back", 5, 5, 90, 90, "transparent", { borderColor: "rgba(232,201,160,0.55)" }),
    L.heading("back", 10, 37, 80, "The Straits", {
      fontFamily: "serif",
      fontSize: 52,
      fontWeight: "medium",
      color: "#F6F1EA",
      textAlign: "center",
      lineHeight: 1,
    }),
    L.label("back", 10, 50, 80, "PERANAKAN BOUTIQUE HOTEL", sand, {
      fontSize: 9,
      textAlign: "center",
      letterSpacing: 0.3,
    }),
    L.rule("back", 47, 57, 6, 0.3, sand),
    L.body("back", 10, 82, 80, "thestraits.my", {
      fontSize: 10,
      color: "#BFD3D0",
      textAlign: "center",
      letterSpacing: 0.06,
    }),
  ];
})();

const vcLaw = (() => {
  const L = layers("vc-law");
  const navy = "#13213C";
  const bronze = "#8C6D3F";
  return [
    L.heading("front", 7, 10, 70, "Hakim, Razak & Partners", {
      fontFamily: "serif",
      fontSize: 20,
      fontWeight: "semibold",
      color: navy,
    }),
    L.label("front", 7, 19.5, 60, "ADVOCATES & SOLICITORS", bronze, { fontSize: 7.5, letterSpacing: 0.3 }),
    L.rule("front", 89, 10, 0.25, 80, "#C9B48A"),
    L.body("front", 7, 47, 70, "Datuk Haris Razak", {
      fontFamily: "serif",
      fontSize: 30,
      fontWeight: "medium",
      color: navy,
    }),
    L.body("front", 7, 57.5, 75, "Senior Partner  ·  LL.B (Hons) Malaya, CLP", {
      fontSize: 10,
      color: "#6B7280",
    }),
    L.rule("front", 7, 71, 10, 0.4, navy),
    L.body(
      "front",
      7,
      76,
      78,
      "+60 3 2093 5500   ·   haris@hakimrazak.com.my\nLevel 22, Menara IQ, TRX, 55188 Kuala Lumpur",
      { fontSize: 9.5, color: navy, lineHeight: 1.6 }
    ),

    L.photo("back", 55, 0, 45, 100, "lady-justice"),
    L.block("back", 55, 0, 45, 100, "linear-gradient(90deg, #13213C 0%, rgba(19,33,60,0) 45%)"),
    L.heading("back", 8, 34, 45, "Hakim, Razak\n& Partners", {
      fontFamily: "serif",
      fontSize: 30,
      fontWeight: "medium",
      color: "#FFFFFF",
      lineHeight: 1.04,
    }),
    L.label("back", 8, 64, 45, "EST. 1998  ·  KUALA LUMPUR", "#C9A86A", { fontSize: 7.5, letterSpacing: 0.3 }),
  ];
})();

// ----------------------------------------------------------------------------
// 2. BROCHURES
// ----------------------------------------------------------------------------
const brPutra = (() => {
  const L = layers("br-putra");
  const teal = "#0B4F6C";
  const ink = "#0B2733";
  const grey = "#4B5B63";
  return [
    // Outside — cover (right panel)
    L.photo("front", 66.667, 0, THIRD, 60, "doctor"),
    L.heading("front", P3, 66, PW, "Putra Specialist", {
      fontFamily: "serif",
      fontSize: 26,
      fontWeight: "semibold",
      color: teal,
    }),
    L.body("front", P3, 74.5, PW, "Healthcare that listens.", { fontSize: 10.5, color: grey }),
    L.label("front", P3, 89, PW, "HOSPITAL  ·  CYBERJAYA", teal, { fontSize: 7.5 }),
    // Outside — fold-in flap (left panel)
    L.block("front", 0, 0, THIRD, 100, "#E8F1F2"),
    L.label("front", P1, 9, PW, "OUR SPECIALTIES", teal),
    L.body(
      "front",
      P1,
      16,
      PW,
      "Cardiology\nOrthopaedics\nPaediatrics\nOncology\nWomen's Health\nDiagnostic Imaging",
      { fontSize: 12.5, fontWeight: "medium", color: ink, lineHeight: 1.85 }
    ),
    L.rule("front", P1, 73, 6, 0.5, teal),
    L.body("front", P1, 77, PW, "24-hour Emergency", { fontSize: 9.5, color: grey }),
    L.body("front", P1, 81.5, PW, "+60 3 8888 0999", { fontSize: 16, fontWeight: "semibold", color: teal }),
    // Outside — back panel (middle)
    L.label("front", P2, 9, PW, "VISIT US", teal),
    L.body("front", P2, 16, PW, "Putra Specialist Hospital\nPersiaran Multimedia\n63000 Cyberjaya, Selangor", {
      fontSize: 10.5,
      color: ink,
      lineHeight: 1.6,
    }),
    L.body("front", P2, 34, PW, "Mon — Sat, 8am — 9pm\nClinics by appointment", {
      fontSize: 9.5,
      color: grey,
      lineHeight: 1.6,
    }),
    L.qr("front", P2, 57, 9, 13, "https://putraspecialist.com.my/book", ink),
    L.body("front", 48, 58, 15, "Book an\nappointment\nonline", { fontSize: 9.5, color: ink, lineHeight: 1.4 }),
    L.body("front", P2, 89, PW, "putraspecialist.com.my", { fontSize: 9.5, fontWeight: "semibold", color: teal }),

    // Inside spread
    L.photo("back", 0, 0, THIRD, 100, "hospital-reception"),
    L.heading("back", P2, 9, PW, "Care, close\nto home.", {
      fontFamily: "serif",
      fontSize: 30,
      fontWeight: "semibold",
      color: teal,
      lineHeight: 1,
    }),
    L.body(
      "back",
      P2,
      31,
      PW,
      "Since 2004, our 210-bed specialist hospital in Cyberjaya has brought more than 80 consultants under one roof — so you see the right specialist, sooner.",
      { fontSize: 9.5, color: grey, lineHeight: 1.65 }
    ),
    L.rule("back", P2, 63, PW, 0.4, "#D6E2E5"),
    L.body("back", P2, 67, 12, "210", {
      fontSize: 30,
      fontWeight: "light",
      color: teal,
      subContent: "beds",
      subFontSize: 9,
      subColor: grey,
    }),
    L.body("back", 51, 67, 12, "80+", {
      fontSize: 30,
      fontWeight: "light",
      color: teal,
      subContent: "consultants",
      subFontSize: 9,
      subColor: grey,
    }),
    L.label("back", P3, 9, PW, "PATIENT SERVICES", teal),
    L.body(
      "back",
      P3,
      16,
      PW,
      "Health screening packages\nMSQH-accredited wards\nInsurance & panel billing\nInternational patient desk\nPharmacy & home delivery",
      { fontSize: 10.5, color: ink, lineHeight: 2 }
    ),
    L.block("back", P3, 74, PW, 16, teal, {
      content: "Health screening\nfrom RM 380",
      fontSize: 12,
      fontWeight: "semibold",
      color: "#FFFFFF",
      lineHeight: 1.25,
      borderRadius: 6,
    }),
  ];
})();

const brSanctuary = (() => {
  const L = layers("br-sanctuary");
  const forest = "#16241D";
  const ivory = "#F5F2EA";
  const gold = "#8A7550";
  const grey = "#6B746F";
  return [
    // Outside — cover
    L.photo("front", 66.667, 0, THIRD, 100, "modern-house"),
    L.block(
      "front",
      66.667,
      0,
      THIRD,
      100,
      "linear-gradient(180deg, rgba(12,20,16,0) 35%, rgba(12,20,16,0.88) 100%)"
    ),
    L.heading("front", P3, 63, PW, "The\nSanctuary", {
      fontFamily: "serif",
      fontSize: 40,
      fontWeight: "medium",
      color: ivory,
      lineHeight: 0.95,
    }),
    L.label("front", P3, 88, PW, "BUKIT TUNKU  ·  FREEHOLD", "#C8B48A", { fontSize: 7.5 }),
    // Outside — flap
    L.photo("front", 0, 0, THIRD, 55, "living-room"),
    L.body("front", P1, 62, PW, "Interiors by\nStudio Arkitek", {
      fontFamily: "serif",
      fontSize: 21,
      fontWeight: "medium",
      color: forest,
      lineHeight: 1.05,
    }),
    L.body("front", P1, 77, PW, "Italian marble, oak floors and Gaggenau kitchens as standard.", {
      fontSize: 9.5,
      color: grey,
      lineHeight: 1.6,
    }),
    // Outside — back panel
    L.label("front", P2, 9, PW, "SALES GALLERY", gold),
    L.body("front", P2, 16, PW, "Jalan Tunku, Bukit Tunku\n50480 Kuala Lumpur", {
      fontSize: 10.5,
      color: forest,
      lineHeight: 1.6,
    }),
    L.body("front", P2, 30, PW, "+60 3 6201 8888\nsanctuarybt.com.my", {
      fontSize: 10.5,
      fontWeight: "semibold",
      color: forest,
      lineHeight: 1.6,
    }),
    L.body(
      "front",
      P2,
      80,
      PW,
      "Developer: Sanctuary Land Sdn Bhd · Developer's Licence 20391-1/03-2027/0412 · Advertising & Sales Permit 20391-1/0412-2027/0315 · Tenure: Freehold",
      { fontSize: 6.5, color: "#8A8F8B", lineHeight: 1.5 }
    ),

    // Inside spread
    L.block("back", 0, 0, THIRD, 100, forest),
    L.label("back", P1, 9, PW, "RESIDENCES", "#C8B48A"),
    L.heading("back", P1, 16, PW, "Only 48 homes,\nset in six acres\nof old forest.", {
      fontFamily: "serif",
      fontSize: 23,
      fontWeight: "medium",
      color: ivory,
      lineHeight: 1.1,
    }),
    L.body(
      "back",
      P1,
      58,
      PW,
      "Low-density living ten minutes from KLCC, with private lift lobbies and a 50-metre infinity pool.",
      { fontSize: 9.5, color: "#C9CFC9", lineHeight: 1.65 }
    ),
    L.photo("back", 33.333, 0, 33.334, 58, "villa-pool"),
    L.rule("back", P2, 63, PW, 0.4, "#D8D2C4"),
    L.body("back", P2, 67, 12, "3,200", {
      fontSize: 24,
      fontWeight: "light",
      color: forest,
      subContent: "sq ft built-up",
      subFontSize: 8.5,
      subColor: grey,
    }),
    L.body("back", 51, 67, 12, "4 + 1", {
      fontSize: 24,
      fontWeight: "light",
      color: forest,
      subContent: "bedrooms",
      subFontSize: 8.5,
      subColor: grey,
    }),
    L.body("back", P2, 85, PW, "Twelve homes per block · four blocks · completion Q4 2028", {
      fontSize: 8.5,
      color: grey,
      lineHeight: 1.5,
    }),
    L.label("back", P3, 9, PW, "PRICED FROM", gold),
    L.body("back", P3, 14, PW, "RM 4.8 mil", {
      fontFamily: "serif",
      fontSize: 34,
      fontWeight: "medium",
      color: forest,
    }),
    L.body(
      "back",
      P3,
      30,
      PW,
      "Freehold title\nCompletion Q4 2028\nPrivate lift lobby\n24-hour concierge\nEV charging in every bay",
      { fontSize: 10, color: forest, lineHeight: 2 }
    ),
    L.block("back", P3, 78, PW, 11, forest, {
      content: "Book a private viewing",
      fontSize: 10,
      fontWeight: "medium",
      color: ivory,
      textAlign: "center",
      borderRadius: 2,
    }),
  ];
})();

const brHalal = (() => {
  const L = layers("br-halal");
  const green = "#0F7B4F";
  const ink = "#111111";
  const grey = "#6B7280";
  const mint = "#BFE3D0";
  const halls = [
    ["A", "Food & Beverage", "Halls A1 — A3"],
    ["B", "Food Technology", "Processing & packaging"],
    ["C", "Halal Pharma", "Cosmetics & personal care"],
    ["D", "Modest Lifestyle", "Fashion & travel"],
  ];
  const programme = [
    ["14\nOKT", "Opening & ministerial keynote", "Main stage · 10am"],
    ["15\nOKT", "Halal supply-chain forum", "Hall C · 9.30am"],
    ["16\nOKT", "FoodTech startup pitch", "Innovation stage · 2pm"],
    ["17\nOKT", "Public day & trade awards", "All halls · 10am"],
  ];
  return [
    // Outside — cover
    L.photo("front", 66.667, 0, THIRD, 52, "food-flatlay"),
    L.heading("front", P3, 62, PW, "Selangor\nHalal &\nFoodTech Expo", {
      fontSize: 24,
      fontWeight: "bold",
      letterSpacing: -0.02,
      lineHeight: 1.02,
      color: ink,
    }),
    L.label("front", P3, 57, PW, "MAEPS  ·  14 — 17 OKT 2027", green, { fontSize: 7.5 }),
    L.body("front", P3, 89, PW, "Exhibitor Directory 2027", { fontSize: 9.5, color: grey }),
    // Outside — back panel
    L.block("front", 33.333, 0, 33.334, 100, green),
    ...(
      [
        ["600+", "exhibitors", 9],
        ["32", "countries", 29],
        ["4", "days of trade, talks & tasting", 49],
      ] as const
    ).map(([n, s, y]) =>
      L.body("front", P2, y, PW, n, {
        fontSize: 34,
        fontWeight: "light",
        color: "#FFFFFF",
        lineHeight: 1,
        subContent: s,
        subFontSize: 10,
        subColor: mint,
      })
    ),
    L.label("front", P2, 75, PW, "ORGANISED BY", mint, { fontSize: 7.5 }),
    L.body("front", P2, 79, PW, "Selangor State Investment Centre\nwith MATRADE & JAKIM", {
      fontSize: 9,
      color: "#FFFFFF",
      lineHeight: 1.5,
    }),
    L.body("front", P2, 90, PW, "selangorhalalexpo.my", { fontSize: 9.5, fontWeight: "semibold", color: "#FFFFFF" }),
    // Outside — flap (floor plan)
    L.label("front", P1, 9, PW, "FLOOR PLAN", green),
    ...halls.flatMap(([letter, title, sub], i) => {
      const y = 16 + i * 14;
      return [
        L.body("front", P1, y, 5, letter!, { fontSize: 22, fontWeight: "bold", color: green, lineHeight: 1 }),
        L.body("front", 11, y, 22, title!, {
          fontSize: 11,
          fontWeight: "semibold",
          color: ink,
          subContent: sub,
          subFontSize: 8.5,
          subColor: grey,
        }),
        ...(i < 3 ? [L.rule("front", P1, y + 11, PW, 0.3, "#E5E7EB")] : []),
      ];
    }),
    L.qr("front", P1, 78, 8, 12, "https://selangorhalalexpo.my/map", ink),
    L.body("front", 14, 80, 19, "Scan for the live\nexhibitor map", { fontSize: 8.5, color: grey, lineHeight: 1.4 }),

    // Inside spread
    L.label("back", P1, 9, PW, "PROGRAMME", green),
    ...programme.flatMap(([date, title, sub], i) => {
      const y = 17 + i * 18;
      return [
        L.body("back", P1, y, 7, date!, { fontSize: 14, fontWeight: "bold", color: green, lineHeight: 1.05 }),
        L.body("back", 12, y, 21, title!, {
          fontSize: 10.5,
          fontWeight: "semibold",
          color: ink,
          lineHeight: 1.25,
          subContent: sub,
          subFontSize: 8.5,
          subColor: grey,
        }),
        ...(i < 3 ? [L.rule("back", P1, y + 13.5, PW, 0.3, "#E5E7EB")] : []),
      ];
    }),
    L.photo("back", 33.333, 0, 33.334, 100, "conference-audience"),
    L.label("back", P3, 9, PW, "WHY EXHIBIT", green),
    L.heading("back", P3, 15, PW, "The region's\nhalal trade,\nunder one roof.", {
      fontSize: 19,
      fontWeight: "semibold",
      letterSpacing: -0.01,
      lineHeight: 1.12,
      color: ink,
    }),
    L.body(
      "back",
      P3,
      40,
      PW,
      "Meet buyers from 32 countries, join B2B matching with MATRADE, and see the latest in food processing, packaging and cold-chain tech.",
      { fontSize: 9.5, color: grey, lineHeight: 1.65 }
    ),
    L.block("back", P3, 79, PW, 11, green, {
      content: "Book a booth — RM 6,800",
      fontSize: 10,
      fontWeight: "semibold",
      color: "#FFFFFF",
      textAlign: "center",
      borderRadius: 4,
    }),
  ];
})();

const brAndaman = (() => {
  const L = layers("br-andaman");
  const sea = "#0E3B43";
  const sand = "#F3EEE6";
  const grey = "#4A5D61";
  return [
    // Outside — front cover (right half)
    L.photo("front", 50, 0, 50, 100, "tropical-resort"),
    L.block("front", 50, 0, 50, 100, "linear-gradient(180deg, rgba(8,30,35,0) 40%, rgba(8,30,35,0.8) 100%)"),
    L.heading("front", 55, 62, 40, "Andaman\nAzure", {
      fontFamily: "serif",
      fontSize: 46,
      fontWeight: "medium",
      color: "#FFFFFF",
      lineHeight: 0.92,
    }),
    L.label("front", 55, 87, 40, "LANGKAWI  ·  RESORT & SPA", sand, { fontSize: 8.5 }),
    // Outside — back cover (left half)
    L.label("front", 5, 9, 40, "STAY WITH US", sea),
    L.body("front", 5, 16, 40, "Jalan Teluk Datai, 07000 Langkawi, Kedah\n+60 4 950 8888  ·  stay@andamanazure.my", {
      fontSize: 10.5,
      color: sea,
      lineHeight: 1.6,
    }),
    L.photo("front", 5, 34, 40, 46, "beach-sunset", { borderRadius: 3 }),
    L.body("front", 5, 87, 40, "andamanazure.my", { fontSize: 10.5, fontWeight: "semibold", color: sea }),

    // Inside centrefold
    L.photo("back", 0, 0, 50, 100, "resort-deck"),
    L.label("back", 55, 9, 40, "THE RESORT", "#B86B4B"),
    L.heading("back", 55, 15, 40, "Where the rainforest\nmeets the Andaman Sea.", {
      fontFamily: "serif",
      fontSize: 25,
      fontWeight: "medium",
      color: sea,
      lineHeight: 1.05,
    }),
    L.body(
      "back",
      55,
      36,
      38,
      "Ninety-two villas tucked into ten acres of ancient rainforest, a private beach on Datai Bay, and a spa that uses only Malaysian botanicals.",
      { fontSize: 10, color: grey, lineHeight: 1.65 }
    ),
    L.rule("back", 55, 60, 40, 0.4, "#D6CCBD"),
    ...(
      [
        ["92", "villas & suites", 55],
        ["3", "restaurants", 69],
        ["1", "private beach", 83],
      ] as const
    ).map(([n, s, x]) =>
      L.body("back", x, 64, 12, n, {
        fontSize: 28,
        fontWeight: "light",
        color: sea,
        subContent: s,
        subFontSize: 9,
        subColor: grey,
      })
    ),
    L.block("back", 55, 84, 27, 9, sea, {
      content: "Reserve from RM 1,280 / night",
      fontSize: 10,
      fontWeight: "medium",
      color: sand,
      textAlign: "center",
      borderRadius: 999,
    }),
  ];
})();

// ----------------------------------------------------------------------------
// 3. CALENDARS
// ----------------------------------------------------------------------------
const calSkyline = (() => {
  const L = layers("cal-skyline");
  return [
    L.photo("front", 0, 0, 100, 100, "kl-skyline"),
    L.block("front", 0, 0, 100, 100, "linear-gradient(180deg, rgba(5,10,20,0) 45%, rgba(5,10,20,0.78) 100%)"),
    L.heading("front", 50, 85.5, 44, "Your Company Sdn Bhd", {
      fontSize: 12,
      fontWeight: "semibold",
      color: "#FFFFFF",
      textAlign: "right",
    }),
    L.label("front", 6, 55, 60, "2027", "#FFFFFF", {
      fontSize: 92,
      fontWeight: "light",
      letterSpacing: -0.04,
      lineHeight: 1,
    }),
    L.label("front", 6, 85, 50, "KALENDAR KORPORAT  ·  CORPORATE CALENDAR", "#D7DEE8", { fontSize: 8.5 }),

    L.photo("back", 0, 0, 38, 100, "klcc-aerial"),
    L.block("back", 0, 60, 38, 40, "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.65))"),
    L.heading("back", 4, 88, 32, "Your Company Sdn Bhd", { fontSize: 9, fontWeight: "semibold", color: "#FFFFFF" }),
    L.calendar("back", 43, 10, 52, 82, 0, {
      content: "Rejab — Syaaban 1448H",
      fontSize: 11,
      fontWeight: "semibold",
      color: "#111111",
      accentColor: "#D92D20",
    }),
  ];
})();

const calKopi = (() => {
  const L = layers("cal-kopi");
  const ink = "#1C1714";
  const copper = "#9A6434";
  return [
    L.photo("front", 0, 0, 55, 100, "espresso-portafilter"),
    L.label("front", 60, 12, 36, "KALENDAR  ·  CALENDAR", copper),
    L.heading("front", 60, 17, 36, "Kopi Kita", {
      fontFamily: "serif",
      fontSize: 36,
      fontWeight: "medium",
      color: ink,
    }),
    L.label("front", 60, 58, 36, "2027", copper, {
      fontFamily: "serif",
      fontSize: 74,
      fontWeight: "normal",
      letterSpacing: -0.02,
      lineHeight: 1,
    }),
    L.body("front", 60, 86, 36, "Bangsar  ·  George Town  ·  Johor Bahru", { fontSize: 8.5, color: "#7A6F66" }),

    L.calendar("back", 5, 10, 57, 82, 7, {
      content: "Safar — Rabiulawal 1449H",
      subContent: "70 tahun Merdeka",
      fontFamily: "serif",
      fontSize: 11,
      fontWeight: "semibold",
      color: ink,
      subColor: "#7A6F66",
      accentColor: "#B4532A",
    }),
    L.photo("back", 67, 0, 33, 100, "latte-cheers"),
  ];
})();

const calHijri = (() => {
  const L = layers("cal-hijri");
  const green = "#0F3D33";
  const gold = "#A8862A";
  const ivory = "#F7F4EC";
  return [
    L.photo("front", 0, 0, 100, 62, "sea-of-clouds"),
    L.heading("front", 10, 69, 80, "Takwim 2027", {
      fontFamily: "serif",
      fontSize: 32,
      fontWeight: "medium",
      color: green,
      textAlign: "center",
    }),
    L.label("front", 10, 80.5, 80, "1448 — 1449 HIJRAH  ·  KALENDAR KORPORAT", gold, {
      fontSize: 8.5,
      textAlign: "center",
    }),
    L.rule("front", 47, 88, 6, 0.4, gold),

    L.block("back", 0, 0, 30, 100, green),
    L.label("back", 4, 12, 23, "SYAWAL 1448H", "#C9A227"),
    L.heading("back", 4, 18.5, 23, "Selamat Hari Raya Aidilfitri", {
      fontFamily: "serif",
      fontSize: 23,
      fontWeight: "medium",
      color: ivory,
      lineHeight: 1.08,
    }),
    L.body("back", 4, 48, 23, "Maaf zahir dan batin.", { fontSize: 9.5, color: "#BFD0C8" }),
    L.body("back", 4, 86, 23, "Your Company Takaful Bhd", { fontSize: 8.5, fontWeight: "semibold", color: ivory }),
    L.calendar("back", 35, 10, 60, 82, 2, {
      content: "Ramadan — Syawal 1448H",
      fontFamily: "serif",
      fontSize: 11,
      fontWeight: "semibold",
      color: green,
      accentColor: "#B42318",
    }),
  ];
})();

const calProsperity = (() => {
  const L = layers("cal-prosperity");
  const brown = "#3B1F14";
  const red = "#B42318";
  return [
    L.photo("front", 0, 0, 100, 68, "golden-flowers"),
    L.heading("front", 7, 78.5, 86, "Golden Prosperity", {
      fontFamily: "serif",
      fontSize: 46,
      fontWeight: "medium",
      color: brown,
    }),
    L.label("front", 7, 74, 86, "2027  ·  丁未年  ·  YEAR OF THE GOAT", red, { fontSize: 10, letterSpacing: 0.28 }),
    L.body("front", 7, 92, 86, "Your Company Sdn Bhd  ·  +60 3 2148 9900  ·  yourcompany.com.my", {
      fontSize: 10,
      color: "#7A6A5F",
    }),

    L.label("back", 7, 5.5, 40, "2027", brown, {
      fontFamily: "serif",
      fontSize: 56,
      fontWeight: "medium",
      letterSpacing: 0,
      lineHeight: 1,
    }),
    L.label("back", 53, 9, 40, "JANUARI — MAC", red, { fontSize: 10, textAlign: "right" }),
    L.calendar("back", 7, 17, 86, 64, 0, {
      calendarVariant: "three-month",
      fontFamily: "serif",
      fontSize: 20,
      fontWeight: "semibold",
      color: brown,
      accentColor: red,
    }),
    L.block("back", 0, 87, 100, 13, red),
    L.heading("back", 7, 90.3, 45, "Your Company Sdn Bhd", { fontSize: 16, fontWeight: "semibold", color: "#FFFFFF" }),
    L.body("back", 50, 91, 43, "+60 3 2148 9900  ·  yourcompany.com.my", {
      fontSize: 10,
      color: "#FBE3DF",
      textAlign: "right",
    }),
  ];
})();

// ----------------------------------------------------------------------------
// 4. BANNERS
// ----------------------------------------------------------------------------
const banSale = (() => {
  const L = layers("ban-sale");
  const yellow = "#FFD400";
  const black = "#0B0B0B";
  return [
    L.photo("front", 50, 0, 50, 100, "yellow-headphones"),
    L.heading("front", 5, 24, 44, "Up to\n50% off", {
      fontSize: 60,
      fontWeight: "bold",
      letterSpacing: -0.035,
      lineHeight: 0.95,
      color: "#FFFFFF",
    }),
    L.label("front", 5, 13, 44, "PAVILION KUALA LUMPUR  ·  LEVEL 3", yellow, { fontSize: 9 }),
    L.body("front", 5, 66, 42, "Grand opening weekend  ·  28 — 31 Aug 2027\nAudio, home & lifestyle brands", {
      fontSize: 12,
      color: "#D4D4D4",
      lineHeight: 1.5,
    }),
    L.block("front", 5, 84, 17, 9, yellow, {
      content: "Shop the sale",
      fontSize: 10,
      fontWeight: "semibold",
      color: black,
      textAlign: "center",
      borderRadius: 999,
    }),

    L.label("back", 50, 22, 46, "50%", black, {
      fontSize: 128,
      fontWeight: "extrabold",
      letterSpacing: -0.05,
      lineHeight: 1,
      textAlign: "right",
      opacity: 0.1,
    }),
    L.heading("back", 5, 22, 60, "Jualan Mega\nMerdeka", {
      fontSize: 56,
      fontWeight: "bold",
      letterSpacing: -0.03,
      lineHeight: 0.95,
      color: black,
    }),
    L.label("back", 5, 13, 60, "70 TAHUN MERDEKA", black, { fontSize: 9 }),
    L.body("back", 5, 66, 60, "Diskaun sehingga 50%  ·  28 — 31 Ogos 2027\nPavilion Kuala Lumpur, Aras 3", {
      fontSize: 12,
      color: black,
      lineHeight: 1.5,
    }),
  ];
})();

const banKopi = (() => {
  const L = layers("ban-kopi");
  const ink = "#1C1714";
  const copper = "#9A6434";
  const cream = "#F4EFE6";
  return [
    L.photo("front", 0, 0, 45, 100, "latte-cheers"),
    L.heading("front", 51, 24, 45, "Buy 1\nFree 1", {
      fontFamily: "serif",
      fontSize: 72,
      fontWeight: "medium",
      lineHeight: 0.9,
      color: ink,
    }),
    L.label("front", 51, 13, 45, "KOPI KITA  ·  DRIVE-THRU NOW OPEN", copper, { fontSize: 9 }),
    L.body("front", 51, 69, 42, "All handcrafted lattes, 7 — 11am daily.\nJalan Klang Lama, Kuala Lumpur", {
      fontSize: 12,
      color: "#5C524A",
      lineHeight: 1.5,
    }),
    L.body("front", 51, 87, 42, "kopikita.com.my", { fontSize: 11, fontWeight: "semibold", color: copper }),

    L.photo("back", 55, 0, 45, 100, "coffee-beans"),
    L.heading("back", 5, 24, 46, "Beli 1\nPercuma 1", {
      fontFamily: "serif",
      fontSize: 62,
      fontWeight: "medium",
      lineHeight: 0.92,
      color: cream,
    }),
    L.label("back", 5, 13, 46, "KOPI KITA  ·  PANDU LALU", "#C08A4F", { fontSize: 9 }),
    L.body("back", 5, 72, 46, "Semua latte, 7 — 11 pagi setiap hari.", { fontSize: 12, color: "#CFC6BC" }),
  ];
})();

const banSummit = (() => {
  const L = layers("ban-summit");
  const night = "#07090F";
  const sky = "#7DD3FC";
  const grey = "#6B7280";
  const agenda = [
    ["09:00", "Opening keynote", "Ministry of Digital"],
    ["10:30", "Digital banking in ASEAN", "Panel"],
    ["13:30", "Sovereign AI & data centres", "Fireside chat"],
    ["15:30", "Cross-border payments & DuitNow", "Panel"],
    ["17:00", "Startup pitch finals", "Main stage"],
  ];
  return [
    L.photo("front", 0, 0, 100, 44, "circuit-blue"),
    L.block("front", 0, 0, 100, 44, `linear-gradient(180deg, rgba(7,9,15,0) 40%, ${night} 100%)`),
    L.heading("front", 8, 52, 84, "KL FinTech\n& Sovereign AI\nSummit", {
      fontSize: 56,
      fontWeight: "bold",
      letterSpacing: -0.03,
      lineHeight: 1,
      color: "#FFFFFF",
    }),
    L.label("front", 8, 48, 84, "KUALA LUMPUR  ·  2 — 3 DECEMBER 2026", sky, { fontSize: 12 }),
    L.body(
      "front",
      8,
      71,
      80,
      "Two days on payments, digital banking and Malaysia's AI infrastructure.\n60 speakers  ·  3,000 delegates",
      { fontSize: 15, color: "#9CA3AF", lineHeight: 1.55 }
    ),
    L.rule("front", 8, 84, 84, 0.12, "#2A2F3A"),
    L.body("front", 8, 87, 55, "MITEC, Kuala Lumpur", {
      fontSize: 18,
      fontWeight: "semibold",
      color: "#FFFFFF",
      subContent: "Register at klfintech.my",
      subFontSize: 13,
      subColor: sky,
    }),
    L.qr("front", 78, 86.5, 14, 9, "https://klfintech.my", "#FFFFFF"),

    L.label("back", 8, 6, 84, "PROGRAMME  ·  DAY ONE", "#2563EB", { fontSize: 12 }),
    ...agenda.flatMap(([time, title, sub], i) => {
      const y = 11 + i * 9;
      return [
        L.body("back", 8, y, 16, time!, { fontSize: 16, fontWeight: "semibold", color: night }),
        L.heading("back", 26, y, 66, title!, {
          fontSize: 16,
          color: night,
          subContent: sub,
          subFontSize: 12,
          subColor: grey,
        }),
        L.rule("back", 8, y + 7.2, 84, 0.1, "#E5E7EB"),
      ];
    }),
    L.photo("back", 0, 58, 100, 42, "conference-audience"),
  ];
})();

const banRaya = (() => {
  const L = layers("ban-raya");
  const ivory = "#F7F4EC";
  const gold = "#C9A227";
  return [
    L.heading("front", 10, 22, 80, "Selamat Hari Raya\nAidilfitri", {
      fontFamily: "serif",
      fontSize: 46,
      fontWeight: "medium",
      color: ivory,
      textAlign: "center",
      lineHeight: 1.02,
    }),
    L.label("front", 10, 13, 80, "MAJLIS RUMAH TERBUKA", gold, {
      fontSize: 10,
      textAlign: "center",
      letterSpacing: 0.32,
    }),
    L.rule("front", 47, 57, 6, 0.6, gold),
    L.body(
      "front",
      10,
      63,
      80,
      "Sabtu, 20 Mac 2027  ·  11 pagi — 3 petang\nDewan Utama, Menara Syarikat Anda, Kuala Lumpur",
      { fontSize: 12, color: ivory, textAlign: "center", lineHeight: 1.6 }
    ),
    L.body("front", 10, 85, 80, "Maaf zahir dan batin daripada seluruh warga Syarikat Anda Sdn Bhd", {
      fontSize: 9.5,
      color: "#9DB8AE",
      textAlign: "center",
    }),

    L.photo("back", 0, 0, 100, 100, "food-flatlay"),
    L.block("back", 0, 0, 100, 100, "rgba(15,61,51,0.84)"),
    L.heading("back", 10, 28, 80, "Jemputan\nRumah Terbuka", {
      fontFamily: "serif",
      fontSize: 44,
      fontWeight: "medium",
      color: ivory,
      textAlign: "center",
      lineHeight: 1.02,
    }),
    L.body("back", 10, 66, 80, "RSVP  ·  hr@syarikatanda.com.my  ·  +60 3 2148 9900", {
      fontSize: 12,
      color: "#E8DDB5",
      textAlign: "center",
    }),
  ];
})();

const plain = (front: string, back: string) => [
  { sideId: "front", backgroundColor: front, accentColor: "#000000", pattern: "none" as const },
  { sideId: "back", backgroundColor: back, accentColor: "#000000", pattern: "none" as const },
];

export const INITIAL_TEMPLATES: DesignTemplate[] = [
  // 1. VISITING CARDS
  {
    id: "tpl-vc-kopi",
    product: "visiting-card",
    nameEn: "Kopi Kita Artisan Roastery (Cream & Copper)",
    nameMs: "Kopi Kita Roastery (Krim & Tembaga)",
    nameZh: "Kopi Kita 南洋精品咖啡馆（奶油铜色名片）",
    categoryTag: "F&B / Specialty Roastery",
    finishBadge: "350gsm Uncoated + Copper Foil",
    dimensionId: "vc-my-std",
    basePriceRm: 45,
    popular: true,
    source: "store",
    backgrounds: plain("#F4EFE6", "#1C1714"),
    elements: vcKopi,
  },
  {
    id: "tpl-vc-petrotech",
    product: "visiting-card",
    nameEn: "Bintang Tech Solutions KLCC (White & Emerald)",
    nameMs: "Bintang Tech Solutions KLCC (Putih & Zamrud)",
    nameZh: "吉隆坡星辰科技企业名片（极简白与翡翠绿）",
    categoryTag: "FinTech / Cloud IT",
    finishBadge: "310gsm Matte + Spot UV",
    dimensionId: "vc-my-std",
    basePriceRm: 55,
    popular: true,
    source: "store",
    backgrounds: plain("#FFFFFF", "#0B0F14"),
    elements: vcBintang,
  },
  {
    id: "tpl-vc-peranakan",
    product: "visiting-card",
    nameEn: "The Straits Boutique Hotel, Penang (Square)",
    nameMs: "Hotel Butik The Straits, Pulau Pinang (Segi Empat)",
    nameZh: "槟城 The Straits 精品酒店（方形名片）",
    categoryTag: "Hospitality / Boutique",
    finishBadge: "350gsm Textured Ivory + Foil",
    dimensionId: "vc-square",
    basePriceRm: 60,
    popular: true,
    source: "store",
    backgrounds: plain("#F6F1EA", "#0F5257"),
    elements: vcStraits,
  },
  {
    id: "tpl-vc-law",
    product: "visiting-card",
    nameEn: "Tetuan Hakim, Razak & Partners (Advocates & Solicitors)",
    nameMs: "Tetuan Hakim, Razak & Rakan-Rakan (Peguambela & Peguamcara)",
    nameZh: "吉隆坡哈金与拉扎克律师事务所（海军蓝名片）",
    categoryTag: "Legal / Chambers",
    finishBadge: "350gsm Linen Ivory + Blind Emboss",
    dimensionId: "vc-my-std",
    basePriceRm: 65,
    popular: false,
    source: "ai",
    aiPromptUsed: "Malaysian advocates & solicitors, navy and bronze, quiet serif typography",
    backgrounds: plain("#FFFFFF", "#13213C"),
    elements: vcLaw,
  },

  // 2. BROCHURES
  {
    id: "tpl-br-selangor-med",
    product: "brochure",
    nameEn: "Putra Specialist Healthcare A4 Tri-Fold Brochure",
    nameMs: "Risalah Lipat Tiga Pusat Pakar Perubatan Putra",
    nameZh: "布特拉专科医疗中心三折页体检宣传册",
    categoryTag: "Healthcare / Medical",
    finishBadge: "157gsm Matte Art + Roll Tri-Fold",
    dimensionId: "br-a4-trifold",
    basePriceRm: 320,
    popular: true,
    source: "store",
    backgrounds: plain("#FFFFFF", "#FFFFFF"),
    elements: brPutra,
  },
  {
    id: "tpl-br-ecoworld",
    product: "brochure",
    nameEn: "The Sanctuary @ Bukit Tunku Luxury Property Brochure",
    nameMs: "Risalah Hartanah Mewah The Sanctuary @ Bukit Tunku KL",
    nameZh: "吉隆坡武吉东姑豪华永久地契公寓三折页楼书",
    categoryTag: "Real Estate / Property",
    finishBadge: "210gsm Art Card + Matte Lam",
    dimensionId: "br-a4-trifold",
    basePriceRm: 390,
    popular: true,
    source: "store",
    backgrounds: plain("#F5F2EA", "#F5F2EA"),
    elements: brSanctuary,
  },
  {
    id: "tpl-br-halal-expo",
    product: "brochure",
    nameEn: "Selangor Halal & FoodTech Expo Directory",
    nameMs: "Direktori Ekspo Halal & Teknologi Makanan Selangor",
    nameZh: "雪兰莪清真食品与科技博览会导览折页",
    categoryTag: "Exhibition / Event",
    finishBadge: "157gsm Gloss Art + Roll Fold",
    dimensionId: "br-a4-trifold",
    basePriceRm: 310,
    popular: false,
    source: "ai",
    aiPromptUsed: "Selangor Halal & FoodTech Expo 2027 MAEPS Serdang exhibitor directory tri-fold",
    backgrounds: plain("#FFFFFF", "#FFFFFF"),
    elements: brHalal,
  },
  {
    id: "tpl-br-langkawi-resort",
    product: "brochure",
    nameEn: "Andaman Azure Langkawi Resort & Spa Bi-Fold Brochure",
    nameMs: "Risalah Korporat Resort & Spa Andaman Azure Langkawi",
    nameZh: "兰卡威安达曼蔚蓝海景度假村双折宣传册",
    categoryTag: "Tourism / Resort",
    finishBadge: "210gsm Matte Art + Center Crease",
    dimensionId: "br-a4-bifold",
    basePriceRm: 340,
    popular: false,
    source: "ai",
    aiPromptUsed: "Langkawi luxury rainforest beach resort bi-fold brochure, sea blue and sand",
    backgrounds: plain("#F3EEE6", "#F3EEE6"),
    elements: brAndaman,
  },

  // 3. CALENDARS
  {
    id: "tpl-cal-2027-my",
    product: "calendar",
    nameEn: "2027 Kuala Lumpur Skyline Corporate Desk Calendar",
    nameMs: "Kalendar Meja Korporat Langit Kuala Lumpur 2027",
    nameZh: "2027 吉隆坡天际线商务台历",
    categoryTag: "2027 Corporate / Skyline",
    finishBadge: "260gsm + Black Wire-O + 700gsm Stand",
    dimensionId: "cal-desk-landscape",
    basePriceRm: 480,
    popular: true,
    source: "store",
    backgrounds: plain("#0F172A", "#FFFFFF"),
    elements: calSkyline,
  },
  {
    id: "tpl-cal-2027-kopi",
    product: "calendar",
    nameEn: "2027 Kopi Kita Café Desk Calendar",
    nameMs: "Kalendar Meja Kafe Kopi Kita 2027",
    nameZh: "2027 Kopi Kita 咖啡馆精品台历",
    categoryTag: "F&B / Lifestyle",
    finishBadge: "260gsm Textured + Brass Wire-O",
    dimensionId: "cal-desk-landscape",
    basePriceRm: 510,
    popular: true,
    source: "store",
    backgrounds: plain("#F4EFE6", "#F4EFE6"),
    elements: calKopi,
  },
  {
    id: "tpl-cal-2027-islamic",
    product: "calendar",
    nameEn: "2027 / 1448–1449H Hijri Corporate Desk Calendar",
    nameMs: "Takwim Korporat Hijrah 1448–1449H / 2027M",
    nameZh: "2027 / 1448H 伊斯兰历商务台历",
    categoryTag: "Islamic / Takaful & Banking",
    finishBadge: "260gsm Matte + Gold Foil",
    dimensionId: "cal-desk-landscape",
    basePriceRm: 495,
    popular: false,
    source: "ai",
    aiPromptUsed: "2027 Hijri 1448–1449H corporate desk calendar, deep green and gold, serene",
    backgrounds: plain("#F7F4EC", "#F7F4EC"),
    elements: calHijri,
  },
  {
    id: "tpl-cal-2027-lunar",
    product: "calendar",
    nameEn: "2027 Golden Prosperity 3-Month Wall Calendar",
    nameMs: "Kalendar Dinding 3-Bulan Golden Prosperity 2027",
    nameZh: "2027 丁未年吉祥如意三月式挂历",
    categoryTag: "Festive / Wall Calendar",
    finishBadge: "A3 Wall Wire-O + Gold Hot Stamp",
    dimensionId: "cal-wall-wireo",
    basePriceRm: 450,
    popular: false,
    source: "ai",
    aiPromptUsed: "2027 Year of the Goat 3-month wall calendar, golden flowers, red and brown",
    backgrounds: plain("#FBF7EF", "#FBF7EF"),
    elements: calProsperity,
  },

  // 4. BANNERS
  {
    id: "tpl-ban-merdeka-promo",
    product: "banner",
    nameEn: "Pavilion Grand Opening & 50% Mega Sale Banner (8ft × 4ft)",
    nameMs: "Sepanduk Pembukaan Rasmi & Jualan Mega (8×4 Kaki)",
    nameZh: "柏威年广场新店盛大开业 50% 大促销横幅 (8×4 尺)",
    categoryTag: "Retail / Mega Sale",
    finishBadge: "380gsm UV Tarpaulin + 8 Eyelets",
    dimensionId: "ban-outdoor-8x4",
    basePriceRm: 95,
    popular: true,
    source: "store",
    backgrounds: plain("#0B0B0B", "#FFD400"),
    elements: banSale,
  },
  {
    id: "tpl-ban-kopi-drivethru",
    product: "banner",
    nameEn: "Kopi Kita Drive-Thru — Buy 1 Free 1 Banner",
    nameMs: "Sepanduk Pandu Lalu Kopi Kita — Beli 1 Percuma 1",
    nameZh: "Kopi Kita 得来速咖啡买一送一横幅",
    categoryTag: "F&B / Drive-Thru Promo",
    finishBadge: "380gsm Outdoor Tarpaulin + Rope",
    dimensionId: "ban-outdoor-8x4",
    basePriceRm: 95,
    popular: true,
    source: "store",
    backgrounds: plain("#F4EFE6", "#1C1714"),
    elements: banKopi,
  },
  {
    id: "tpl-ban-fintech-summit",
    product: "banner",
    nameEn: "KL FinTech & Sovereign AI Summit 2026 Roll-Up Bunting",
    nameMs: "Bunting Gegulung Sidang Kemuncak FinTech & AI KL 2026",
    nameZh: "2026 吉隆坡金融科技与人工智能峰会易拉宝",
    categoryTag: "Conference / Roll-Up Standee",
    finishBadge: "Synthetic PP + Roll-Up Stand",
    dimensionId: "ban-bunting-2x6",
    basePriceRm: 135,
    popular: false,
    source: "ai",
    aiPromptUsed: "KL FinTech & AI Summit 2026 roll-up bunting, midnight and sky blue",
    backgrounds: plain("#07090F", "#FFFFFF"),
    elements: banSummit,
  },
  {
    id: "tpl-ban-aidilfitri-openhouse",
    product: "banner",
    nameEn: "Majlis Rumah Terbuka Aidilfitri Corporate Banner (8ft × 4ft)",
    nameMs: "Sepanduk Majlis Rumah Terbuka Aidilfitri Korporat (8×4 Kaki)",
    nameZh: "企业开斋节门户开放庆典横幅 (8×4 尺)",
    categoryTag: "Festive / Corporate Event",
    finishBadge: "380gsm Tarpaulin + 8 Brass Eyelets",
    dimensionId: "ban-outdoor-8x4",
    basePriceRm: 95,
    popular: false,
    source: "ai",
    aiPromptUsed: "Hari Raya Aidilfitri corporate open house banner, deep green, ivory and gold",
    backgrounds: plain("#0F3D33", "#0F3D33"),
    elements: banRaya,
  },
];
