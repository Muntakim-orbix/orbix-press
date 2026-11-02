"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePress } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import { Language, ProductCategory, UserRole } from "@/types/press";
import {
  Printer,
  PackageCheck,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  Check,
  ChevronDown,
  Globe,
  LogIn,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Home,
  PenTool,
} from "lucide-react";

type Appearance = "system" | "light" | "dark";
const THEME_KEY = "cetakpro-theme";

/** Persisted System / Light / Dark appearance, mirrored onto <html data-theme>. */
function useAppearance(): [Appearance, (a: Appearance) => void] {
  const [appearance, setAppearanceState] = useState<Appearance>("system");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") setAppearanceState(saved);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const setAppearance = (a: Appearance) => {
    setAppearanceState(a);
    const root = document.documentElement;
    if (a === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", a);
    try {
      if (a === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, a);
    } catch {
      /* storage unavailable */
    }
  };
  return [appearance, setAppearance];
}

/** Whether the page is dark right now: chosen Dark, or Automatic on a dark system. */
function useIsDark(appearance: Appearance) {
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return appearance === "dark" || (appearance === "system" && systemDark);
}

const ROLE_PROFILES: Record<
  Exclude<UserRole, "guest">,
  { initials: string; name: string; title: string; tint: string }
> = {
  customer: {
    initials: "AF",
    name: "Ahmad Faiz",
    title: "Kopi Kita Roastery Sdn Bhd",
    tint: "from-emerald-400 to-emerald-600",
  },
  admin: {
    initials: "NH",
    name: "Nurul Huda",
    title: "Operations Admin",
    tint: "from-blue-400 to-blue-600",
  },
  design: {
    initials: "JT",
    name: "Jason Tan",
    title: "Pre-Press Designer",
    tint: "from-purple-400 to-purple-600",
  },
  accounts: {
    initials: "SS",
    name: "Siti Sarah",
    title: "Accounts & Billing",
    tint: "from-amber-400 to-amber-600",
  },
};

export const Navbar: React.FC = () => {
  const {
    lang,
    setLang,
    role,
    setRole,
    activeView,
    setActiveView,
    studioProduct,
    openStudioWithProduct,
    orders,
    designerSubmissions,
    setAuthModalOpen,
    resetDemoData,
    toast,
  } = usePress();

  const t = TRANSLATIONS[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [appearance, setAppearance] = useAppearance();
  const isDark = useIsDark(appearance);

  // Keep the document language in sync for screen readers and hyphenation.
  useEffect(() => {
    document.documentElement.lang = lang === "ms" ? "ms" : lang === "zh" ? "zh-Hans" : "en";
  }, [lang]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const menuProducts: { id: ProductCategory; label: string }[] = [
    { id: "visiting-card", label: t.nav.visitingCard },
    { id: "brochure", label: t.nav.brochure },
    { id: "calendar", label: t.nav.calendar },
    { id: "banner", label: t.nav.banner },
  ];

  const pendingReviewsCount = designerSubmissions.filter(
    (s) => s.status === "pending_review"
  ).length;

  const roleOptions: { id: UserRole; label: string; dot: string }[] = [
    { id: "customer", label: t.roles.customer, dot: "bg-emerald-500" },
    { id: "admin", label: t.roles.admin, dot: "bg-blue-500" },
    { id: "design", label: t.roles.design, dot: "bg-purple-500" },
    { id: "accounts", label: t.roles.accounts, dot: "bg-amber-500" },
    { id: "guest", label: t.roles.guest, dot: "bg-slate-400" },
  ];

  const languages: { code: Language; label: string }[] = [
    { code: "en", label: "EN" },
    { code: "ms", label: "BM" },
    { code: "zh", label: "中文" },
  ];

  const profile = role === "guest" ? null : ROLE_PROFILES[role];

  const navItem = (active: boolean) =>
    `press relative shrink-0 px-3 py-1.5 rounded-full text-[13px] transition-colors ${
      active
        ? "bg-slate-900 text-slate-50"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
    }`;

  const productNav = (
    <>
      <button
        onClick={() => setActiveView("landing")}
        aria-current={activeView === "landing" ? "page" : undefined}
        className={navItem(activeView === "landing")}
      >
        {t.nav.home}
      </button>
      {menuProducts.map((item) => {
        const isActive = activeView === "studio" && studioProduct === item.id;
        return (
          <button
            key={item.id}
            onClick={() => openStudioWithProduct(item.id, "store")}
            aria-current={isActive ? "page" : undefined}
            className={navItem(isActive)}
          >
            {item.label}
          </button>
        );
      })}
    </>
  );

  return (
    <>
      <header
        className={`sticky top-0 z-40 material-bar transition-shadow duration-300 ${
          scrolled ? "hairline-b shadow-[0_8px_24px_-16px_rgba(0,0,0,0.18)]" : "hairline-b"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-4">
          {/* Brand */}
          <button
            onClick={() => setActiveView("landing")}
            className="press flex items-center gap-2.5 text-left shrink-0 rounded-xl"
            aria-label={`${t.brandName} — ${t.nav.home}`}
          >
            <span className="theme-fixed w-8 h-8 rounded-[10px] bg-gradient-to-b from-slate-800 to-slate-950 flex items-center justify-center shadow-apple-sm shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.22)]">
              <Printer className="w-4 h-4 text-white" strokeWidth={2.2} />
            </span>
            <span className="text-[17px] font-semibold tracking-tight text-slate-900">
              {t.brandName}
            </span>
          </button>

          {/* Product navigation (desktop) */}
          <nav
            aria-label="Products"
            className="hidden lg:flex flex-1 items-center justify-center gap-0.5"
          >
            {productNav}
          </nav>

          <div className="flex-1 lg:hidden" />

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            {role !== "guest" && (
              <button
                onClick={() => setActiveView("customer-portal")}
                aria-current={activeView === "customer-portal" ? "page" : undefined}
                className={`press hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] transition-colors ${
                  activeView === "customer-portal"
                    ? "bg-slate-900/[0.07] text-slate-900"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
                }`}
              >
                <PackageCheck className="w-4 h-4" />
                <span className="hidden md:inline lg:hidden xl:inline">{t.nav.myOrders}</span>
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900/[0.08] text-slate-700 text-[11px] font-semibold tabular-nums inline-flex items-center justify-center">
                  {orders.length}
                </span>
              </button>
            )}

            <button
              onClick={() => {
                if (role === "guest" || role === "customer") {
                  setRole("admin");
                } else {
                  setActiveView("staff-portal");
                }
              }}
              aria-current={activeView === "staff-portal" ? "page" : undefined}
              className={`press relative hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] transition-colors ${
                activeView === "staff-portal"
                  ? "bg-slate-900/[0.07] text-slate-900"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden md:inline">{t.nav.staffPortal}</span>
              {pendingReviewsCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[11px] font-semibold tabular-nums inline-flex items-center justify-center">
                  {pendingReviewsCount}
                </span>
              )}
            </button>

            {/* Day / night */}
            <button
              onClick={() => setAppearance(isDark ? "light" : "dark")}
              aria-label={isDark ? "Switch to day mode" : "Switch to night mode"}
              title={isDark ? "Day mode" : "Night mode"}
              className="press w-9 h-9 rounded-full inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.05]"
            >
              {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Account & demo menu */}
            <div className="relative ml-1" ref={menuRef}>
              {role === "guest" ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setAuthModalOpen(true)}
                    className="press inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] bg-blue-600 text-white hover:bg-blue-700"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{t.nav.loginRegister}</span>
                  </button>
                  <button
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-label="Demo settings"
                    className="press w-8 h-8 rounded-full inline-flex items-center justify-center text-slate-500 hover:bg-slate-900/[0.05]"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="press inline-flex items-center gap-1.5 h-9 pl-1 pr-2 rounded-full hover:bg-slate-900/[0.05]"
                >
                  <span
                    className={`w-7 h-7 rounded-full bg-gradient-to-b ${profile!.tint} text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white shadow-apple-sm`}
                  >
                    {profile!.initials}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-300 ease-spring ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              )}

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] w-[300px] origin-top-right animate-pop-in rounded-2xl bg-white/95 backdrop-blur-2xl shadow-apple-xl ring-1 ring-black/5 overflow-hidden"
                >
                  {profile && (
                    <div className="px-4 pt-4 pb-3 flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-full bg-gradient-to-b ${profile.tint} text-white text-sm font-semibold flex items-center justify-center`}
                      >
                        {profile.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-slate-900 truncate">
                          {profile.name}
                        </p>
                        <p className="text-[13px] text-slate-500 truncate">
                          {profile.title}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="px-2 pb-2 pt-1">
                    <p className="px-2 pt-1 pb-1.5 text-[12px] font-medium text-slate-500">
                      View demo as
                    </p>
                    {roleOptions.map((r) => {
                      const selected = role === r.id;
                      return (
                        <button
                          key={r.id}
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setRole(r.id);
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[14px] text-slate-800 hover:bg-slate-900/[0.05] text-left transition-colors"
                        >
                          <span className={`w-2 h-2 rounded-full ${r.dot} shrink-0`} />
                          <span className="flex-1 truncate">{r.label}</span>
                          {selected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hairline-t px-4 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600">
                      <Globe className="w-4 h-4 text-slate-400" />
                      Language
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Language"
                      className="inline-flex p-0.5 rounded-lg bg-slate-900/[0.06]"
                    >
                      {languages.map((l) => (
                        <button
                          key={l.code}
                          role="radio"
                          aria-checked={lang === l.code}
                          onClick={() => setLang(l.code)}
                          className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-all ${
                            lang === l.code
                              ? "bg-elevated text-slate-900 shadow-apple-sm"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="hairline-t px-4 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600">
                      {appearance === "dark" ? (
                        <Moon className="w-4 h-4 text-slate-400" />
                      ) : (
                        <Sun className="w-4 h-4 text-slate-400" />
                      )}
                      Appearance
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Appearance"
                      className="inline-flex p-0.5 rounded-lg bg-slate-900/[0.06]"
                    >
                      {(
                        [
                          { id: "system", label: "Automatic", icon: <Monitor className="w-3.5 h-3.5" /> },
                          { id: "light", label: "Light", icon: <Sun className="w-3.5 h-3.5" /> },
                          { id: "dark", label: "Dark", icon: <Moon className="w-3.5 h-3.5" /> },
                        ] as const
                      ).map((a) => (
                        <button
                          key={a.id}
                          role="radio"
                          aria-checked={appearance === a.id}
                          aria-label={a.label}
                          title={a.label}
                          onClick={() => setAppearance(a.id)}
                          className={`w-9 py-1 rounded-md inline-flex items-center justify-center transition-all ${
                            appearance === a.id
                              ? "bg-elevated text-slate-900 shadow-apple-sm"
                              : "text-slate-500 hover:text-slate-900"
                          }`}
                        >
                          {a.icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="hairline-t p-2">
                    <button
                      onClick={() => {
                        resetDemoData();
                        setMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[14px] text-slate-700 hover:bg-slate-900/[0.05] text-left transition-colors"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-400" />
                      {t.nav.resetDemo}
                    </button>
                    {role !== "guest" && (
                      <button
                        onClick={() => {
                          setRole("guest");
                          setMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-[14px] text-rose-600 hover:bg-rose-50 text-left transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        {t.nav.logout}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Product navigation (tablet) */}
        <nav
          aria-label="Products"
          className="hidden md:flex lg:hidden no-scrollbar overflow-x-auto px-4 sm:px-6 pb-2 -mt-0.5 items-center gap-1"
        >
          {productNav}
        </nav>
      </header>

      {/* iOS-style tab bar (phones) */}
      <nav
        aria-label="Primary"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 material-bar hairline-t pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-[52px]">
          {(
            [
              {
                id: "landing",
                label: t.nav.home,
                icon: <Home className="w-[22px] h-[22px]" />,
                active: activeView === "landing",
                onClick: () => setActiveView("landing"),
                badge: 0,
              },
              {
                id: "studio",
                label: "Studio",
                icon: <PenTool className="w-[22px] h-[22px]" />,
                active: activeView === "studio",
                onClick: () => openStudioWithProduct(studioProduct || "visiting-card", "store"),
                badge: 0,
              },
              {
                id: "orders",
                label: t.nav.myOrders,
                icon: <PackageCheck className="w-[22px] h-[22px]" />,
                active: activeView === "customer-portal",
                onClick: () => setActiveView("customer-portal"),
                badge: 0,
              },
              {
                id: "staff",
                label: t.nav.staffPortal,
                icon: <ShieldCheck className="w-[22px] h-[22px]" />,
                active: activeView === "staff-portal",
                onClick: () => {
                  if (role === "guest" || role === "customer") setRole("admin");
                  else setActiveView("staff-portal");
                },
                badge: pendingReviewsCount,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={tab.onClick}
              aria-current={tab.active ? "page" : undefined}
              className={`press relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                tab.active ? "text-blue-600" : "text-slate-500"
              }`}
            >
              <span className="relative">
                {tab.icon}
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-semibold leading-4 text-center tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full px-1">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Dynamic-Island style status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-1/2 z-50 animate-toast-in pointer-events-none max-w-[calc(100vw-32px)]"
        >
          <div className="theme-fixed pointer-events-auto flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full bg-slate-950 text-white text-[13px] shadow-apple-xl ring-1 ring-white/10">
            <span className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
            </span>
            <span className="leading-snug truncate">{toast}</span>
          </div>
        </div>
      )}
    </>
  );
};
