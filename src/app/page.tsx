"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useArtworkHistory } from "@/hooks/useArtworkHistory";
import {
  useDialogFocus,
  useViewFocus,
  useFullscreenFocus,
} from "@/hooks/useWorkspaceAccessibility";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Factory,
  IdCard,
  ReceiptText,
  Truck,
  Wallet,
  Layers,
  LayoutDashboard,
  Moon,
  Package,
  Palette,
  Plus,
  Printer,
  Save,
  Search,
  Command,
  ShieldCheck,
  Sun,
  Type,
  Users,
  X,
} from "lucide-react";
import type { Artwork, Job, Role } from "@/lib/workspace";
import { template } from "@/lib/design-model";
import { PageView } from "@/components/editor/PageView";
import { allowed } from "@/lib/erp-model";
import { rm, Stat, type ErpData } from "@/components/erp/ui";
import InventoryView from "@/components/erp/InventoryView";
import PurchasingView from "@/components/erp/PurchasingView";
import EquipmentView from "@/components/erp/EquipmentView";
import EmployeesView from "@/components/erp/EmployeesView";
import PayrollView from "@/components/erp/PayrollView";
import ExpensesView from "@/components/erp/ExpensesView";
import Attention from "@/components/erp/Attention";
import { InviteDialog } from "@/components/account/AccountDialogs";
const DesignEditor = dynamic(() => import("@/components/editor/DesignEditor"), {
  ssr: false,
  loading: () => <div className="editor-loading" role="status">Opening the editor…</div>,
});
type Person = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
};
type Data = ErpData & {
  designs: Artwork[];
  contacts: {
    id: string;
    name: string;
    email: string;
    status: string;
    note: string;
  }[];
  users: Person[];
  audit: { action: string; actor: string; at: string }[];
};
const catalog = [
  {
    id: "card",
    label: "Business cards",
    detail: "A small card. A lasting impression.",
    size: "90 × 54 mm",
    price: 0.45,
    ratio: 1.75,
  },
  {
    id: "brochure",
    label: "Brochures",
    detail: "Give your story room to unfold.",
    size: "A4 · 297 × 210 mm",
    price: 1.8,
    ratio: 1.414,
  },
  {
    id: "banner",
    label: "Banners",
    detail: "Make a bigger first impression.",
    size: "850 × 1545 mm",
    price: 85,
    ratio: 0.55,
  },
  {
    id: "calendar",
    label: "Calendars",
    detail: "Stay on their desk all year.",
    size: "240 × 200 mm",
    price: 12,
    ratio: 1.2,
  },
];
const stages = [
  "Submitted",
  "Prepress review",
  "Printing",
  "Finishing",
  "Quality check",
  "Dispatched",
  "Delivered",
];
const empty: Data = {
  designs: [],
  orders: [],
  inventory: [],
  movements: [],
  suppliers: [],
  purchaseOrders: [],
  machines: [],
  maintenance: [],
  employees: [],
  leave: [],
  payroll: [],
  expenses: [],
  contacts: [],
  users: [],
  audit: [],
};
const blank: Artwork = {
  id: "",
  ownerId: "",
  name: "Untitled design",
  product: "card",
  pages: template("card", "photo"),
  updatedAt: "",
};
export default function Page() {
  const [user, setUser] = useState<Person | null>(null),
    [ready, setReady] = useState(false),
    [data, setData] = useState<Data>(empty),
    [view, setView] = useState("overview"),
    [theme, setTheme] = useState("light"),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false),
    [accounts, setAccounts] = useState<Account[]>([]),
    [unavailable, setUnavailable] = useState(false),
    [full, setFull] = useState(false),
    [quantity, setQuantity] = useState(250),
    [checkout, setCheckout] = useState(false),
    [search, setSearch] = useState(""),
    [tracking, setTracking] = useState<Job | null>(null),
    [contact, setContact] = useState(false),
    [invite, setInvite] = useState(false),
    [viewingAs, setViewingAs] = useState("");
  const {
    artwork: design,
    edit: setDesign,
    reset: resetDesign,
    commit: commitDesign,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useArtworkHistory(blank);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(blank));
  const [commands, setCommands] = useState(false),
    [commandSearch, setCommandSearch] = useState("");
  const [pendingNavigation, setPendingNavigation] = useState<
    null | (() => void)
  >(null);
  const [savedAt, setSavedAt] = useState("");
  const mainRef = useRef<HTMLElement>(null);
  const latestDesignRef = useRef(design);
  latestDesignRef.current = design;
  const dirty = JSON.stringify(design) !== savedSnapshot;
  const dialogOpen =
    checkout || !!tracking || contact || commands || !!pendingNavigation;
  useDialogFocus(
    checkout
      ? "checkout"
      : tracking
        ? "tracking"
        : contact
          ? "contact"
          : commands
            ? "commands"
            : pendingNavigation
              ? "leave"
              : false,
  );
  useViewFocus(`${user?.id ?? "signed-out"}:${view}`);
  useFullscreenFocus(full, dialogOpen);
  function requestNavigation(next: () => void) {
    if (view === "studio" && dirty) setPendingNavigation(() => next);
    else next();
  }
  function navigate(next: string) {
    if (next === view) return;
    requestNavigation(() => {
      setFull(false);
      setView(next);
      setSearch("");
    });
  }
  useEffect(() => {
    const before = (event: BeforeUnloadEvent) => {
      if (dirty && view === "studio") {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty, view]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        user &&
        !dialogOpen
      ) {
        e.preventDefault();
        setCommands(true);
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "s" &&
        view === "studio" &&
        !dialogOpen
      ) {
        e.preventDefault();
        if (!busy) void save();
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "z" &&
        view === "studio" &&
        !dialogOpen
      ) {
        const element = e.target as HTMLElement;
        if (
          ["INPUT", "TEXTAREA"].includes(element.tagName) ||
          element.isContentEditable
        )
          return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (tracking) {
      const latest = data.orders.find((o) => o.id === tracking.id);
      if (latest) setTracking(latest);
    }
  }, [data.orders]);
  const product = catalog.find((p) => p.id === design.product)!;
  const staff = !!user && user.role !== "client";
  async function refresh() {
    const r = await fetch("/api/workspace");
    // An expired session re-opens as the same person.
    if (r.status === 401) {
      if (viewingAs) await viewAs(viewingAs);
      return;
    }
    if (r.ok) setData(await r.json());
  }
  async function signedIn(b: { user: Person }) {
    setUser(b.user);
    setViewingAs(b.user.id);
    setView("overview");
    await refresh();
  }
  /** People the workspace can be viewed as; empty when role switching is off. */
  async function loadAccounts(): Promise<Account[]> {
    const r = await fetch("/api/session/role");
    if (!r.ok) {
      setUnavailable(true);
      return [];
    }
    const list = (await r.json()).accounts as Account[];
    setAccounts(list);
    return list;
  }
  /** Switch the whole workspace to another person's role and data. */
  async function viewAs(id: string) {
    const r = await fetch("/api/session/role", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: id }),
    });
    const b = await r.json();
    if (!r.ok) {
      setToast(b.error ?? "Could not switch role");
      return;
    }
    setData(empty);
    setTracking(null);
    setFull(false);
    resetDesign(blank);
    setSavedSnapshot(JSON.stringify(blank));
    setSavedAt("");
    await signedIn(b);
  }
  useEffect(() => {
    const t =
      localStorage.getItem("press-appearance") ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(t);
    document.documentElement.dataset.theme = t;
    // No sign-in screen: resume the current session, or open as the administrator.
    Promise.all([fetch("/api/session"), loadAccounts()])
      .then(async ([r, list]) => {
        if (r.ok) await signedIn(await r.json());
        else {
          const admin = list.find((a) => a.role === "admin") ?? list[0];
          if (admin) await viewAs(admin.id);
        }
      })
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      void refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [user]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingNavigation) setPendingNavigation(null);
        else if (commands) {
          setCommands(false);
          setCommandSearch("");
        } else if (contact) setContact(false);
        else if (tracking) setTracking(null);
        else if (checkout) setCheckout(false);
        else setFull(false);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [pendingNavigation, commands, contact, tracking, checkout]);
  async function action(payload: object) {
    setBusy(true);
    try {
      const r = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const b = await r.json();
      if (!r.ok) throw new Error(b.error);
      await refresh();
      const kind = (payload as { action?: string }).action;
      if (kind === "user" || kind === "user.create") await loadAccounts();
      return b;
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Request failed");
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    const b = await action({ action: "save", design });
    if (b) {
      commitDesign(
        JSON.stringify(latestDesignRef.current) === JSON.stringify(design)
          ? b.design
          : {
              ...latestDesignRef.current,
              id: b.design.id,
              ownerId: b.design.ownerId,
              updatedAt: b.design.updatedAt,
            },
      );
      setSavedSnapshot(JSON.stringify(b.design));
      setSavedAt(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      setToast("Saved to your private library");
    }
    return b;
  }
  function appearance() {
    const t = theme === "light" ? "dark" : "light";
    setTheme(t);
    document.documentElement.dataset.theme = t;
    localStorage.setItem("press-appearance", t);
  }
  function start(p = "card") {
    requestNavigation(() => {
      const next = { ...blank, product: p, pages: template(p, "photo") };
      resetDesign(next);
      setSavedSnapshot(JSON.stringify(next));
      setSavedAt("");
      setView("studio");
    });
  }
  function openDesign(next: Artwork) {
    requestNavigation(() => {
      resetDesign(next);
      setSavedSnapshot(JSON.stringify(next));
      setSavedAt("");
      setView("studio");
    });
  }
  // Navigation mirrors the server's read permissions; the API still enforces them.
  const sections: [string, string[]][] = staff
    ? (
        [
          [
            "OPERATIONS",
            [
              "overview",
              ...(["admin", "designer"].includes(user!.role)
                ? ["studio", "designs"]
                : []),
              ...(allowed(user!.role, "orders") ? ["orders"] : []),
              ...(allowed(user!.role, "crm") ? ["crm"] : []),
            ],
          ],
          [
            "STOCK & PRODUCTION",
            (["inventory", "purchasing", "equipment"] as const).filter((v) =>
              allowed(user!.role, v),
            ),
          ],
          [
            "PEOPLE",
            (["employees", "payroll"] as const).filter((v) =>
              allowed(user!.role, v),
            ),
          ],
          [
            "FINANCE",
            (["billing", "expenses"] as const).filter((v) =>
              allowed(user!.role, v),
            ),
          ],
          [
            "ADMINISTRATION",
            user!.role === "admin" ? ["team", "audit"] : [],
          ],
        ] as [string, string[]][]
      )
        .filter(([, views]) => views.length)
    : [["CREATE & MANAGE", ["overview", "studio", "designs", "orders"]]];
  const available = sections.flatMap(([, views]) => views);
  // A screen this role cannot use falls back to the first one it can.
  useEffect(() => {
    if (user && available.length && !available.includes(view))
      setView(available[0]);
  });
  const erpProps = {
    data,
    role: user?.role ?? "client",
    busy,
    act: action,
    notify: setToast,
  } as const;
  const labels: Record<string, string> = {
    overview: staff ? "Overview" : "My workspace",
    studio: "Design studio",
    designs: "My designs",
    orders: staff ? "Production orders" : "My orders",
    crm: "Customers",
    inventory: "Inventory",
    purchasing: "Purchasing",
    equipment: "Equipment",
    employees: "Employees",
    payroll: "Payroll",
    billing: "Invoices",
    expenses: "Expenses",
    team: "Team & access",
    audit: "Activity log",
  };
  const icons: Record<string, typeof Box> = {
    overview: LayoutDashboard,
    studio: Palette,
    designs: Layers,
    orders: Package,
    crm: Users,
    inventory: Box,
    purchasing: Truck,
    equipment: Factory,
    employees: IdCard,
    payroll: Wallet,
    billing: CreditCard,
    expenses: ReceiptText,
    team: ShieldCheck,
    audit: Layers,
  };
  if (!ready)
    return (
      <div className="loading" role="status">
        <span className="loading-mark">
          <Printer size={30} />
        </span>
        <strong>The Press</strong>
        <span>Preparing your workspace</span>
      </div>
    );
  if (!user)
    return (
      <div className="loading" role="status">
        <span className="loading-mark">
          <Printer size={30} />
        </span>
        <strong>The Press</strong>
        <span>
          {unavailable
            ? "Role switching is turned off on this server."
            : "Preparing your workspace"}
        </span>
      </div>
    );
  return (
    <div className="app-shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <div className="wordmark">
          <span className="brand-icon">
            <Printer size={20} />
          </span>
          the press<span className="brand-dot">.</span>
        </div>
        <div className="workspace-label">
          <span className="workspace-avatar">{staff ? "O" : user.name[0]}</span>
          <div>
            <strong>{staff ? "ORBIX ERP" : "Personal workspace"}</strong>
            <small>
              {staff ? "Print operations" : "Your ideas start here"}
            </small>
          </div>
        </div>
        <nav aria-label="Workspace" className={staff ? "grouped-nav" : ""}>
          {sections.map(([caption, views]) => (
            <div className="nav-group" key={caption}>
              <span className="nav-caption">{caption}</span>
              {views.map((v) => {
                const Icon = icons[v];
                return (
                  <button
                    key={v}
                    onClick={() => navigate(v)}
                    aria-current={view === v ? "page" : undefined}
                    className={view === v ? "active" : ""}
                  >
                    <Icon size={18} />
                    {labels[v]}
                    {v === "studio" && <span className="new-tag">CREATE</span>}
                    {v === "orders" && data.orders.length > 0 && (
                      <span className="count">{data.orders.length}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {!staff && (
            <div className="help-card">
              <CircleHelp size={22} />
              <strong>Your print, simplified.</strong>
              <p>
                Make it yours. Save it.
                <br />
                We’ll bring it to life.
              </p>
            </div>
          )}
          <div className="sidebar-actions">
            <button className="appearance" onClick={appearance}>
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}{" "}
              {theme === "light" ? "Dark mode" : "Light mode"}
            </button>
          </div>
          <div className="profile">
            <span className="user-avatar">
              {user.name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>{roleNames[user.role]}</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <ChevronRight size={14} /> <strong>{labels[view]}</strong>
          </div>
          <div className="topbar-right">
            <button
              className="command-trigger"
              onClick={() => setCommands(true)}
              aria-label="Jump to a workspace. Command or Control K"
            >
              <Search size={15} />
              <span>Jump to…</span>
              <kbd>⌘ K</kbd>
            </button>
            <label className="role-switch">
              <span>View as</span>
              {/* Tinted by role; the pulse remounts, and so replays, on every switch. */}
              <span className="role-glow" data-role={user.role}>
              <span className="role-glow-pulse" key={user.id} aria-hidden="true" />
              <select
                value={user.id}
                aria-label="View the workspace as"
                onChange={(e) => {
                  const id = e.target.value;
                  requestNavigation(() => void viewAs(id));
                }}
              >
                {roleOrder.flatMap((role) =>
                  accounts
                    .filter((a) => a.role === role)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {roleNames[role]} · {a.name}
                      </option>
                    )),
                )}
              </select>
              </span>
            </label>
            <span className="header-monogram">P.</span>
          </div>
        </header>
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          aria-label={labels[view]}
          className={
            view === "studio" ? "main-content studio-content" : "main-content"
          }
        >
          {view === "overview" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    {staff
                      ? "CONNECTED OPERATIONS"
                      : "A FRESH START, EVERY DAY"}
                  </span>
                  <h1>
                    {staff
                      ? "Everything, in good order."
                      : `Hello, ${user.name.split(" ")[0]}.`}
                    <span className="accent-dot" aria-hidden="true">
                      ✳
                    </span>
                  </h1>
                  <p className="muted">
                    {staff
                      ? "Your print business, from first conversation to final delivery."
                      : "Let’s turn your next idea into something you can hold."}
                  </p>
                </div>
                {(!staff || ["admin", "designer"].includes(user.role)) && (
                  <button className="primary" onClick={() => start()}>
                    <Plus size={17} />
                    Create a design
                  </button>
                )}
              </div>
              <div className="stats-grid">
                {(staff && !allowed(user.role, "orders")
                  ? [
                      [
                        "HEADCOUNT",
                        data.employees.filter((e) => e.status !== "resigned")
                          .length,
                        IdCard,
                      ],
                      [
                        "ON LEAVE",
                        data.employees.filter((e) => e.status === "on leave")
                          .length,
                        Users,
                      ],
                      [
                        "LEAVE REQUESTS",
                        data.leave.filter((l) => l.status === "pending").length,
                        Check,
                      ],
                    ]
                  : [
                      [
                        staff ? "TOTAL ORDERS" : "MY DESIGNS",
                        staff ? data.orders.length : data.designs.length,
                        Layers,
                      ],
                      [
                        staff ? "IN PRODUCTION" : "ACTIVE ORDERS",
                        data.orders.filter((o) => o.stage < 6).length,
                        Package,
                      ],
                      [
                        staff ? "DELIVERED" : "COMPLETED ORDERS",
                        data.orders.filter((o) => o.stage === 6).length,
                        Check,
                      ],
                    ]
                ).map(([label, value, Icon]) => {
                  const I = Icon as typeof Box;
                  return (
                    <div className="stat-card" key={String(label)}>
                      <span>
                        {String(label)}
                        <I size={18} />
                      </span>
                      <strong>{String(value).padStart(2, "0")}</strong>
                      <small>
                        {label === "MY DESIGNS"
                          ? "A home for your good ideas"
                          : staff && !allowed(user.role, "orders")
                            ? "From your people records"
                            : "Always connected to your workspace"}
                      </small>
                    </div>
                  );
                })}
              </div>
              {!staff ? (
                <>
                  <section className="hero-banner">
                    <div>
                      <span className="eyebrow">
                        FROM SCREEN TO SOMETHING REAL
                      </span>
                      <h2>
                        Your brand.
                        <br />
                        Out in the world.
                      </h2>
                      <p>
                        Start with a template. Make it yours.
                        <br />
                        We’ll handle the perfect print.
                      </p>
                      <button onClick={() => start()}>
                        Find your canvas <ArrowUpRight size={18} />
                      </button>
                    </div>
                    <div className="hero-print" aria-hidden="true">
                      <div className="paper-back">
                        GOOD
                        <br />
                        THINGS
                        <br />
                        TAKE SHAPE.<span>THE PRESS · PRINTED WITH PURPOSE</span>
                      </div>
                      <div className="paper-front">
                        <span>
                          kopi kita<span className="coffee-dot">✳</span>
                        </span>
                        <small>
                          GOOD COFFEE.
                          <br />
                          GREAT COMPANY.
                        </small>
                        <em>Est. Kuala Lumpur — 2026</em>
                      </div>
                    </div>
                    <span className="hero-number">01 / THE POSSIBILITIES</span>
                  </section>
                  <div className="section-heading">
                    <h2>What are we making?</h2>
                    <span className="muted">Pick a product to get started</span>
                  </div>
                  <div className="product-grid">
                    {catalog.map((p, i) => (
                      <button
                        className="product-card"
                        key={p.id}
                        onClick={() => start(p.id)}
                      >
                        <div
                          className={"product-art art-" + i}
                          aria-hidden="true"
                        >
                          <div>
                            {i === 0 ? (
                              <>
                                <b>
                                  MAKE
                                  <br />
                                  YOUR
                                  <br />
                                  MARK.
                                </b>
                                <small>YOUR NAME HERE</small>
                              </>
                            ) : i === 1 ? (
                              <>
                                <b>
                                  an idea
                                  <br />
                                  worth
                                  <br />
                                  <em>unfolding.</em>
                                </b>
                                <small>THE COLLECTION / 2026</small>
                              </>
                            ) : i === 2 ? (
                              <>
                                <b>
                                  GO
                                  <br />
                                  BIG<span>↗</span>
                                </b>
                                <small>STAND OUT. EVERYWHERE.</small>
                              </>
                            ) : (
                              <>
                                <small>A YEAR OF POSSIBILITIES</small>
                                <b>
                                  20
                                  <br />
                                  27
                                </b>
                                <span>● ● ● ● ● ● ●</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="product-info">
                          <div>
                            <h3>{p.label}</h3>
                            <p>{p.detail}</p>
                          </div>
                          <ArrowUpRight size={18} />
                        </div>
                        <small>From RM {p.price.toFixed(2)} / piece</small>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                <Attention
                  data={data}
                  role={user.role}
                  onOpen={(v) => navigate(v)}
                />
                {allowed(user.role, "orders") && (
                <section className="panel">
                  <div className="section-heading">
                    <h2>Operations at a glance</h2>
                    <button
                      className="text-button"
                      onClick={() => navigate("orders")}
                    >
                      Open production <ArrowRight size={16} />
                    </button>
                  </div>
                  <div className="pipeline">
                    {stages.map((s, i) => (
                      <div key={s}>
                        <strong>
                          {data.orders.filter((o) => o.stage === i).length}
                        </strong>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <p className="muted">
                    Orders appear here as clients submit their artwork. Review
                    approval is required before production starts.
                  </p>
                </section>
                )}
                </>
              )}
              {(!staff || allowed(user.role, "orders")) && (
              <>
              <div className="section-heading">
                <h2>{staff ? "Recent jobs" : "Recent designs"}</h2>
                <button
                  className="text-button"
                  onClick={() => navigate(staff ? "orders" : "designs")}
                >
                  View all <ArrowRight size={16} />
                </button>
              </div>
              {!staff ? (
                <div className="design-grid">
                  {data.designs.slice(0, 3).map((d) => (
                    <button
                      className="saved-card"
                      key={d.id}
                      onClick={() => openDesign(d)}
                    >
                      <div className="saved-thumb">
                        <PageView page={d.pages[0]} product={d.product} />
                      </div>
                      <strong>{d.name}</strong>
                      <span>
                        {catalog.find((p) => p.id === d.product)?.label} ·
                        Private design <ArrowUpRight size={15} />
                      </span>
                    </button>
                  ))}
                  {!data.designs.length && (
                    <div className="empty-state">
                      <Layers />
                      <h3>Your next idea belongs here.</h3>
                      <p>
                        Create a design and save it to your private library.
                      </p>
                      <button className="secondary" onClick={() => start()}>
                        Create your first design
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <OrderList
                  orders={data.orders.slice(0, 4)}
                  onTrack={setTracking}
                />
              )}
              </>
              )}
            </>
          )}
          {view === "studio" && (
            <div className={full ? "studio fullscreen" : "studio"}>
              <div className="studio-heading">
                <div>
                  <span className="eyebrow">YOUR CREATIVE SPACE</span>
                  <input
                    className="design-name"
                    aria-label="Design name"
                    value={design.name}
                    onChange={(e) =>
                      setDesign({ ...design, name: e.target.value })
                    }
                    maxLength={80}
                  />
                  <span className="save-status" role="status">
                    <i className={dirty ? "unsaved" : ""} />
                    {busy
                      ? "Saving…"
                      : dirty
                        ? "Unsaved changes"
                        : savedAt
                          ? `Saved at ${savedAt}`
                          : design.id
                            ? "All changes saved"
                            : "New design"}
                  </span>
                </div>
                <div className="button-row flex items-center gap-2">
                  <button className="secondary" disabled={busy} onClick={save}>
                    <Save size={16} />
                    Save design
                  </button>
                  {user.role === "client" && (
                    <button
                      className="primary"
                      onClick={() => setCheckout(true)}
                    >
                      Order prints
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
              <DesignEditor
                artwork={design}
                edit={setDesign}
                undo={undo}
                redo={redo}
                canUndo={canUndo}
                canRedo={canRedo}
                full={full}
                setFull={setFull}
                notify={setToast}
              />
              <div className="studio-bottom">
                <span>
                  <Check size={14} />
                  Double-click text to edit · drag photos onto the page or
                  into frames
                </span>
                <span>
                  ⌘ S save<span className="shortcut-divider">·</span>⌘ D
                  duplicate<span className="shortcut-divider">·</span>⌫ delete
                </span>
              </div>
            </div>
          )}
          {view === "designs" && (
            <>
              <PageHeading
                eyebrow="YOUR CREATIVE LIBRARY"
                title="Good ideas live here."
                description="Private designs, ready whenever you are."
              />
              <button className="primary" onClick={() => start()}>
                <Plus size={16} />
                New design
              </button>
              <div className="design-grid spaced">
                {data.designs.map((d) => (
                  <button
                    className="saved-card"
                    key={d.id}
                    onClick={() => openDesign(d)}
                  >
                    <div className="saved-thumb">
                      <PageView page={d.pages[0]} product={d.product} />
                    </div>
                    <strong>{d.name}</strong>
                    <span>
                      {catalog.find((p) => p.id === d.product)?.label}
                      <ArrowUpRight size={16} />
                    </span>
                  </button>
                ))}
              </div>
              {!data.designs.length && (
                <div className="empty-state">
                  <Layers />
                  <h3>A clean slate.</h3>
                  <p>Save your first design from the studio.</p>
                </div>
              )}
            </>
          )}
          {view === "orders" && (
            <>
              <PageHeading
                eyebrow={
                  staff ? "PRINT OPERATIONS" : "FROM OUR PRESS TO YOUR DOOR"
                }
                title={
                  staff ? "The production board." : "Your prints, on their way."
                }
                description={
                  staff
                    ? "Review artwork and move approved jobs through production."
                    : "Follow every step, from artwork approval to delivery."
                }
              />
              <div className="search-field flex items-center gap-2">
                <Search size={17} />
                <input
                  aria-label="Search orders"
                  placeholder="Search by order, design or customer…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <OrderList
                orders={data.orders.filter((o) =>
                  (o.id + o.design.name + o.customer)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                )}
                onTrack={setTracking}
                nextStep={
                  ["admin", "designer", "production"].includes(user.role)
                    ? (o) =>
                        ["admin", "designer"].includes(user.role) &&
                        !o.approved ? (
                          <button
                            disabled={busy}
                            className="secondary"
                            onClick={() =>
                              action({ action: "review", id: o.id })
                            }
                          >
                            <Check size={15} />
                            Approve artwork
                          </button>
                        ) : ["admin", "production"].includes(user.role) &&
                          o.approved &&
                          o.stage < 6 ? (
                          <button
                            disabled={busy}
                            className="primary"
                            onClick={() =>
                              action({ action: "advance", id: o.id })
                            }
                          >
                            Move to {stages[o.stage + 1]}
                            <ArrowRight size={15} />
                          </button>
                        ) : (
                          <span className="muted">
                            {o.stage === 6
                              ? "Complete"
                              : o.approved
                                ? "With production"
                                : "Awaiting artwork review"}
                          </span>
                        )
                    : undefined
                }
              />
            </>
          )}
          {view === "crm" && (
            <>
              <div className="page-heading">
                <PageHeading
                  eyebrow="CRM / RELATIONSHIPS"
                  title="People behind the prints."
                  description="Keep customer conversations connected to your operations."
                />
                <button className="primary" onClick={() => setContact(true)}>
                  <Plus size={16} />
                  Add contact
                </button>
              </div>
              <div className="contact-grid">
                {data.contacts.map((c) => (
                  <article className="panel contact-card" key={c.id}>
                    <span className="contact-avatar">{c.name[0]}</span>
                    <span className="badge">{c.status}</span>
                    <h3>{c.name}</h3>
                    <p className="muted">{c.email}</p>
                    <div className="field-divider" />
                    <small>RELATIONSHIP NOTE</small>
                    <p>{c.note}</p>
                  </article>
                ))}
              </div>
            </>
          )}
          {view === "inventory" && <InventoryView {...erpProps} />}
          {view === "purchasing" && <PurchasingView {...erpProps} />}
          {view === "equipment" && <EquipmentView {...erpProps} />}
          {view === "employees" && <EmployeesView {...erpProps} />}
          {view === "payroll" && <PayrollView {...erpProps} />}
          {view === "expenses" && <ExpensesView {...erpProps} />}
          {view === "billing" && (
            <>
              <PageHeading
                eyebrow="ERP / ACCOUNTS"
                title="A clear view of the numbers."
                description="Invoices are generated from server-calculated order totals. Record confirmed payments here."
              />
              <div className="stats-grid">
                {[
                  ["INVOICED", data.orders.reduce((s, o) => s + o.total, 0)],
                  [
                    "OUTSTANDING",
                    data.orders
                      .filter((o) => !o.paid)
                      .reduce((s, o) => s + o.total, 0),
                  ],
                  [
                    "COLLECTED",
                    data.orders
                      .filter((o) => o.paid)
                      .reduce((s, o) => s + o.total, 0),
                  ],
                ].map(([l, n]) => (
                  <Stat key={l} label={String(l)} value={rm(Number(n))} />
                ))}
              </div>
              <div className="panel table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice / Order</th>
                      <th>Customer</th>
                      <th className="num">Total</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.orders.map((o) => (
                      <tr key={o.id}>
                        <td>INV-{o.id}</td>
                        <td>{o.customer}</td>
                        <td className="num">{rm(o.total)}</td>
                        <td>
                          <span
                            className={"badge " + (!o.paid ? "warning" : "")}
                          >
                            {o.paid ? "Paid" : "Outstanding"}
                          </span>
                        </td>
                        <td>
                          {!o.paid && (
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() =>
                                action({ action: "pay", id: o.id })
                              }
                            >
                              Record payment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!data.orders.length && (
                  <div className="empty-state">
                    Invoices will appear when clients place orders.
                  </div>
                )}
              </div>
            </>
          )}
          {view === "team" && (
            <>
              <div className="page-heading">
                <PageHeading
                  eyebrow="ADMINISTRATION / ACCESS CONTROL"
                  title="The right tools. The right people."
                  description="Individual accounts with server-enforced permissions. Disabling access revokes existing sessions."
                />
                <button className="primary" onClick={() => setInvite(true)}>
                  <Plus size={16} />
                  Add person
                </button>
              </div>
              <div className="panel table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Team member</th>
                      <th>Login</th>
                      <th>Role</th>
                      <th>Access</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className="badge">{u.role}</span>
                        </td>
                        <td>
                          <button
                            disabled={u.id === user.id || busy}
                            className="secondary"
                            onClick={() =>
                              action({
                                action: "user",
                                id: u.id,
                                active: !u.active,
                              })
                            }
                          >
                            {u.active ? "Disable" : "Enable"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {view === "audit" && (
            <>
              <PageHeading
                eyebrow="ERP / AUDIT TRAIL"
                title="Every action, accounted for."
                description="A temporary record of who changed what and when."
              />
              <section className="panel">
                {data.audit.map((a, i) => (
                  <div className="audit-row" key={i}>
                    <ShieldCheck size={17} />
                    <div>
                      <strong>{a.action}</strong>
                      <small>
                        {a.actor} · {new Date(a.at).toLocaleString()}
                      </small>
                    </div>
                  </div>
                ))}
                {!data.audit.length && (
                  <p className="muted">Workspace actions will appear here.</p>
                )}
              </section>
            </>
          )}
        </main>
        <footer className="app-footer">
          <span>
            THE PRESS{" "}
            <span className="muted">/ A little ink. A lot of possibility.</span>
          </span>
          <span>
            PART OF <b>ORBIX ERP</b>
            <i />
          </span>
        </footer>
      </div>
      {invite && (
        <InviteDialog
          busy={busy}
          act={action}
          notify={setToast}
          onClose={() => setInvite(false)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {commands && (
        <div className="modal-backdrop">
          <section
            className="modal command-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Jump to workspace"
          >
            <div className="command-search">
              <Search size={20} />
              <input
                data-autofocus
                placeholder="Where would you like to go?"
                aria-label="Find a workspace"
                value={commandSearch}
                onChange={(e) => setCommandSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    document
                      .querySelector<HTMLButtonElement>(
                        ".command-results button",
                      )
                      ?.click();
                  }
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    document
                      .querySelector<HTMLButtonElement>(
                        ".command-results button",
                      )
                      ?.focus();
                  }
                }}
              />
              <button
                onClick={() => {
                  setCommands(false);
                  setCommandSearch("");
                }}
                aria-label="Close navigation"
              >
                <X size={18} />
              </button>
            </div>
            <div className="command-results">
              {available
                .filter((v) =>
                  labels[v].toLowerCase().includes(commandSearch.toLowerCase()),
                )
                .map((v) => {
                  const Icon = icons[v];
                  return (
                    <button
                      key={v}
                      onClick={() => {
                        setCommands(false);
                        setCommandSearch("");
                        navigate(v);
                      }}
                    >
                      <Icon size={19} />
                      <span>{labels[v]}</span>
                      {view === v ? (
                        <Check size={16} />
                      ) : (
                        <ArrowRight size={16} />
                      )}
                    </button>
                  );
                })}
              {!available.some((v) =>
                labels[v].toLowerCase().includes(commandSearch.toLowerCase()),
              ) && (
                <p className="empty-state">
                  No workspace found. Try “design” or “orders”.
                </p>
              )}
            </div>
            <div className="command-foot">
              <span>Find your focus.</span>
              <span>
                <kbd>tab</kbd> to explore <kbd>esc</kbd> to close
              </span>
            </div>
          </section>
        </div>
      )}
      {pendingNavigation && (
        <div className="modal-backdrop">
          <section
            className="modal leave-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-title"
          >
            <span className="dialog-symbol">
              <Save size={25} />
            </span>
            <h2 id="leave-title">Keep your latest idea?</h2>
            <p className="muted">
              You have unsaved changes to “{design.name}”. Save them before
              moving on.
            </p>
            <div className="leave-actions">
              <button
                data-autofocus
                className="primary wide"
                disabled={busy}
                onClick={async () => {
                  const next = pendingNavigation;
                  if (await save()) {
                    setPendingNavigation(null);
                    next();
                  }
                }}
              >
                {busy ? "Saving…" : "Save and continue"}
              </button>
              <button
                className="secondary wide"
                onClick={() => {
                  const next = pendingNavigation;
                  setPendingNavigation(null);
                  resetDesign(JSON.parse(savedSnapshot));
                  next();
                }}
              >
                Discard changes
              </button>
              <button
                className="text-button"
                onClick={() => setPendingNavigation(null)}
              >
                Keep editing
              </button>
            </div>
          </section>
        </div>
      )}
      {checkout && (
        <div className="modal-backdrop fixed inset-0 flex items-center justify-center">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Order prints"
          >
            <button
              className="modal-close"
              onClick={() => setCheckout(false)}
              aria-label="Close order"
            >
              <X />
            </button>
            <span className="eyebrow">READY TO MAKE IT REAL?</span>
            <h2>One step closer to print.</h2>
            <p className="muted">
              {design.name} · {product.label}
            </p>
            <label>
              Quantity
              <input
                type="number"
                min={50}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </label>
            <div className="order-summary">
              <span>Standard stock & finishing</span>
              <b>RM {(quantity * product.price).toFixed(2)}</b>
            </div>
            <p className="muted small-text">
              Your design is saved as an order snapshot. Our prepress team will
              review it before printing. This demo records an invoice; no
              payment is charged.
            </p>
            <button
              className="primary wide"
              disabled={
                busy ||
                quantity < 50 ||
                quantity > 10000 ||
                !Number.isInteger(quantity)
              }
              onClick={async () => {
                const b = await save();
                if (b) {
                  const o = await action({
                    action: "order",
                    designId: b.design.id,
                    quantity,
                  });
                  if (o) {
                    setCheckout(false);
                    setView("orders");
                    setToast("Order " + o.id + " submitted for artwork review");
                  }
                }
              }}
            >
              Submit order
              <ArrowRight size={16} />
            </button>
          </section>
        </div>
      )}
      {tracking && (
        <div className="modal-backdrop fixed inset-0 flex items-center justify-center">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Order timeline"
          >
            <button
              className="modal-close"
              onClick={() => setTracking(null)}
              aria-label="Close timeline"
            >
              <X />
            </button>
            <span className="eyebrow">ORDER TRACKING</span>
            <h2>{tracking.id}</h2>
            <p className="muted">
              {tracking.design.name} · {tracking.quantity} pieces
            </p>
            {/* The approved artwork itself, page by page, as the order snapshot holds it. */}
            <div className="order-pages" aria-label="Artwork pages">
              {tracking.design.pages.map((pg) => (
                <PageView key={pg.id} page={pg} product={tracking.design.product} />
              ))}
            </div>
            <div className="timeline">
              {stages.map((s, i) => (
                <div className={i <= tracking.stage ? "done" : ""} key={s}>
                  <span>
                    {i < tracking.stage ? <Check size={13} /> : i + 1}
                  </span>
                  <strong>{s}</strong>
                  {i === tracking.stage && <small>Current stage</small>}
                </div>
              ))}
            </div>
            {staff && tracking.materials && (
              <>
                <h3>Production</h3>
                <p className="small-text muted">
                  Printed on {tracking.machine} ·{" "}
                  {tracking.materials
                    .map((m) => `${m.quantity.toLocaleString()} ${m.unit} ${m.name}`)
                    .join(" · ")}
                </p>
              </>
            )}
            <h3>Activity</h3>
            {tracking.history.map((h, i) => (
              <p className="small-text muted" key={i}>
                {h.label} · {new Date(h.at).toLocaleString()}
              </p>
            ))}
          </section>
        </div>
      )}
      {contact && (
        <div className="modal-backdrop fixed inset-0 flex items-center justify-center">
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Add contact"
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              if (
                await action({
                  action: "contact",
                  name: fd.get("name"),
                  email: fd.get("email"),
                  note: fd.get("note"),
                })
              ) {
                setContact(false);
                setToast("Customer added to CRM");
              }
            }}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setContact(false)}
              aria-label="Close contact"
            >
              <X />
            </button>
            <span className="eyebrow">BUILD A RELATIONSHIP</span>
            <h2>Add a customer.</h2>
            <label>
              Company or name
              <input name="name" required maxLength={100} />
            </label>
            <label>
              Email
              <input name="email" type="email" required maxLength={150} />
            </label>
            <label>
              Relationship note
              <textarea name="note" required maxLength={500} />
            </label>
            <button disabled={busy} className="primary wide">
              Save contact
              <Plus size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="heading-block">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p className="muted">{description}</p>
    </div>
  );
}
type Account = { id: string; name: string; role: Role };
/** Order of the "View as" menu: staff first, clients last. */
const roleOrder: Role[] = ["admin", "designer", "production", "accounts", "hr", "client"];
const roleNames: Record<Role, string> = {
  client: "Client",
  designer: "Designer",
  production: "Production",
  accounts: "Accounts",
  hr: "HR",
  admin: "Administrator",
};
/** Orders with their stage up front; staff who can act see the next step beside it. */
function OrderList({
  orders,
  onTrack,
  nextStep,
}: {
  orders: Job[];
  onTrack: (o: Job) => void;
  nextStep?: (o: Job) => ReactNode;
}) {
  return (
    <div className="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th>Order / Design</th>
            <th>Stage</th>
            {nextStep && <th>Next step</th>}
            <th>Customer</th>
            <th>Quantity</th>
            <th>
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <strong>{o.design.name}</strong>
                <small>{o.id}</small>
              </td>
              <td>
                <span className="badge">{stages[o.stage]}</span>
              </td>
              {nextStep && <td className="next-step">{nextStep(o)}</td>}
              <td>{o.customer}</td>
              <td>{o.quantity.toLocaleString()} pcs</td>
              <td>
                <button className="text-button" onClick={() => onTrack(o)}>
                  Track
                  <ArrowUpRight size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!orders.length && (
        <div className="empty-state">
          <Package size={30} />
          <h3>No orders yet.</h3>
          <p>Submitted print orders and their progress will appear here.</p>
        </div>
      )}
    </div>
  );
}
