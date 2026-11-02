import { Language } from "@/types/press";

export const TRANSLATIONS: Record<
  Language,
  {
    brandName: string;
    brandTagline: string;
    nav: {
      home: string;
      visitingCard: string;
      brochure: string;
      calendar: string;
      banner: string;
      myOrders: string;
      staffPortal: string;
      loginRegister: string;
      logout: string;
      demoSwitcher: string;
      resetDemo: string;
    };
    roles: {
      guest: string;
      customer: string;
      admin: string;
      design: string;
      accounts: string;
    };
    hero: {
      badge: string;
      title: string;
      subtitle: string;
      ctaStudio: string;
      ctaTrack: string;
      stat1Label: string;
      stat2Label: string;
      stat3Label: string;
      stat4Label: string;
    };
    services: {
      sectionTitle: string;
      sectionSubtitle: string;
      startingFrom: string;
      chooseStore: string;
      generateAi: string;
      startBlank: string;
      customDimensions: string;
      visitingCardDesc: string;
      brochureDesc: string;
      calendarDesc: string;
      bannerDesc: string;
    };
    studio: {
      title: string;
      subtitle: string;
      modeStore: string;
      modeAi: string;
      modeBlank: string;
      dimensions: string;
      activeSide: string;
      bothSidesPreview: string;
      singleSideEdit: string;
      bleedGuide: string;
      gridLines: string;
      addText: string;
      addBadge: string;
      addQr: string;
      addShape: string;
      addCalendarGrid: string;
      addContactBlock: string;
      addPhoto: string;
      freePhotos: string;
      aiTitle: string;
      aiCompanyLabel: string;
      aiTaglineLabel: string;
      aiContactLabel: string;
      aiIndustryLabel: string;
      aiStyleLabel: string;
      aiGenerateBtn: string;
      aiGenerating: string;
      inspectorTitle: string;
      elementContent: string;
      subContent: string;
      fontSize: string;
      fontWeight: string;
      textColor: string;
      bgColor: string;
      canvasTheme: string;
      paperStock: string;
      finishing: string;
      quantity: string;
      estimatedTotal: string;
      saveDesignBtn: string;
      submitOrderBtn: string;
      sendAdminReviewBtn: string;
      deleteElement: string;
      duplicateElement: string;
    };
    customer: {
      portalTitle: string;
      portalSubtitle: string;
      tabTimeline: string;
      tabPreviousOrders: string;
      tabMyDesigns: string;
      tabNewOrder: string;
      loginTitle: string;
      registerTitle: string;
      stage1: string;
      stage2: string;
      stage3: string;
      stage4: string;
      stage5: string;
      stage6: string;
      stage7: string;
      trackTimelineHeader: string;
      reorderBtn: string;
      editInStudioBtn: string;
      orderWithDesignBtn: string;
      createNewOrderBtn: string;
    };
    staff: {
      portalTitle: string;
      roleAdmin: string;
      roleDesign: string;
      roleAccounts: string;
      adminOrders: string;
      adminStaff: string;
      adminCalendar: string;
      adminEquipment: string;
      adminInventory: string;
      adminReviews: string;
      designQueue: string;
      designComposer: string;
      designSubmittedList: string;
      accountsOverview: string;
      accountsQuotations: string;
      accountsInvoices: string;
      currentMonthSales: string;
      totalAnnualSales: string;
      outstandingReceivables: string;
      sstCollected: string;
    };
  }
> = {
  en: {
    brandName: "CetakPro Malaysia",
    brandTagline: "Integrated Commercial Offset & Digital Press System",
    nav: {
      home: "Home",
      visitingCard: "Visiting Card",
      brochure: "Company Brochures",
      calendar: "Calendar",
      banner: "Banner",
      myOrders: "My Orders",
      staffPortal: "Staff Portal",
      loginRegister: "Register / Login",
      logout: "Sign Out",
      demoSwitcher: "Interactive Demo Role:",
      resetDemo: "Reset Demo Data",
    },
    roles: {
      guest: "Guest (Logged Out)",
      customer: "Customer (Ahmad Faiz - Kopi Kita)",
      admin: "Staff: Admin (Nurul Huda)",
      design: "Staff: Design (Jason Tan)",
      accounts: "Staff: Accounts (Siti Sarah)",
    },
    hero: {
      badge: "New — AI layouts in English, BM & 中文",
      title: "Design it. Proof it.\nPrint it perfectly.",
      subtitle:
        "Visiting cards, brochures, 2027 calendars and banners — designed in your browser, proofed to the millimetre and tracked from press to doorstep.",
      ctaStudio: "Start designing",
      ctaTrack: "Track an order",
      stat1Label: "24-hour express in Klang Valley",
      stat2Label: "Heidelberg offset & HP Indigo",
      stat3Label: "300 DPI CMYK with 3 mm bleed",
      stat4Label: "SST-ready invoicing in RM",
    },
    services: {
      sectionTitle: "Choose what you’re printing.",
      sectionSubtitle:
        "Start from a curated template, let AI lay it out in three languages, or begin with a press-ready blank canvas.",
      startingFrom: "From",
      chooseStore: "Customize",
      generateAi: "Generate with AI",
      startBlank: "Blank canvas",
      customDimensions: "Multi-Side & Custom Dimensions",
      visitingCardDesc:
        "Standard MY 90×54mm, Square 65×65mm, or Custom size. Double-sided interactive canvas with 260gsm/310gsm Art Card, Matte Lamination, Gold Stamping & Spot UV.",
      brochureDesc:
        "A4 Bi-Fold, A4 Tri-Fold (DL), and A3 Corporate Profiles. Interactive Outside & Inside spread editor with fold-line guides on 128gsm/157gsm Art Paper.",
      calendarDesc:
        "2027 Malaysian Desk Tent & Wall Wire-O Calendars complete with Malaysia Federal/State Public Holidays, School Holidays, Hijri & Lunar dates.",
      bannerDesc:
        "Roll-Up Bunting (2×6 ft), Outdoor Tarpaulin Banners (8×4 ft), and X-Stand displays with grommet/eyelet markers and UV weather-resistant ink.",
    },
    studio: {
      title: "Design Studio",
      subtitle:
        "Customize every dimension, flip between Front & Back / Inside spreads, drag elements on the canvas, or synthesize layouts with AI.",
      modeStore: "Templates",
      modeAi: "AI",
      modeBlank: "Blank",
      dimensions: "Dimensions & Preset",
      activeSide: "Canvas Side / Page",
      bothSidesPreview: "All Sides Preview",
      singleSideEdit: "Interactive Canvas Editor",
      bleedGuide: "3mm Bleed & Safe Zone",
      gridLines: "Ruler & Grid",
      addText: "+ Text Layer",
      addBadge: "+ Brand Badge",
      addQr: "+ DuitNow / Web QR",
      addShape: "+ Accent Block",
      addCalendarGrid: "+ 2027 MY Calendar Grid",
      addContactBlock: "+ MY Address Block",
      addPhoto: "+ Free Photo",
      freePhotos: "Free photos · Unsplash licence, OK for print",
      aiTitle: "AI Print Layout Synthesizer (EN / BM / 中文)",
      aiCompanyLabel: "Company / Brand Name",
      aiTaglineLabel: "Tagline / Services",
      aiContactLabel: "Phone, Email & Malaysian Location",
      aiIndustryLabel: "Malaysian Industry Sector",
      aiStyleLabel: "Visual Style & Color Palette",
      aiGenerateBtn: "Generate Multi-Side AI Design",
      aiGenerating: "Synthesizing CMYK Vector Layout...",
      inspectorTitle: "Layer Inspector & Press Order Specs",
      elementContent: "Primary Text / Label",
      subContent: "Secondary Line / Subtext",
      fontSize: "Font Size (px)",
      fontWeight: "Font Weight",
      textColor: "Text / Foreground Color",
      bgColor: "Box Fill Color",
      canvasTheme: "Side Background & Batik/Geo Pattern",
      paperStock: "Paper / Material Stock",
      finishing: "Finishing & Lamination",
      quantity: "Print Quantity (pcs)",
      estimatedTotal: "Estimated Print Total (incl. 6% SST)",
      saveDesignBtn: "Save to My Designs",
      submitOrderBtn: "Submit Order to Press",
      sendAdminReviewBtn: "Send to Admin for Review",
      deleteElement: "Delete Layer",
      duplicateElement: "Duplicate",
    },
    customer: {
      portalTitle: "Your orders",
      portalSubtitle:
        "Track every printing and delivery milestone from design submission to doorstep arrival, view past orders, and manage your generated designs.",
      tabTimeline: "Live Order Timeline & Tracking",
      tabPreviousOrders: "Previous Orders & Reorder",
      tabMyDesigns: "My Saved & AI Designs",
      tabNewOrder: "Create New Print Order",
      loginTitle: "Customer Sign In",
      registerTitle: "Register Corporate / SME Account",
      stage1: "1. Design Submitted",
      stage2: "2. Pre-Press & Admin Review",
      stage3: "3. Offset / Digital Printing",
      stage4: "4. Finishing & Cutting",
      stage5: "5. QC & Packaging",
      stage6: "6. Out for Delivery",
      stage7: "7. Received",
      trackTimelineHeader: "Full Production & Delivery Stage Pipeline",
      reorderBtn: "One-Click Reorder",
      editInStudioBtn: "Customize in Studio",
      orderWithDesignBtn: "Order Print with This Design",
      createNewOrderBtn: "Submit New Order to Press",
    },
    staff: {
      portalTitle: "Press operations",
      roleAdmin: "Admin Role (Operations & All Access)",
      roleDesign: "Design Role (DTP Studio & Admin Review)",
      roleAccounts: "Accounts Role (Invoices, Quotations & Sales)",
      adminOrders: "All Orders & Stage Control",
      adminStaff: "Staff Directory & Shifts",
      adminCalendar: "Press Work Calendar",
      adminEquipment: "Press Equipment & Machines",
      adminInventory: "Paper & Ink Inventory",
      adminReviews: "Designer Review Approvals",
      designQueue: "Customer Artwork Queue",
      designComposer: "Create & Submit Design to Admin",
      designSubmittedList: "My Submissions to Admin",
      accountsOverview: "Sales & Financial Summary",
      accountsQuotations: "Quotations Manager",
      accountsInvoices: "Tax Invoices & Billing",
      currentMonthSales: "Current Month Sales (Oct 2026)",
      totalAnnualSales: "Total YTD Sales (2026)",
      outstandingReceivables: "Pending Invoices (Receivables)",
      sstCollected: "6% SST Tax Collected",
    },
  },
  ms: {
    brandName: "CetakPro Malaysia",
    brandTagline: "Sistem Pengurusan Percetakan Offset & Digital Bersepadu",
    nav: {
      home: "Laman Utama",
      visitingCard: "Kad Perniagaan",
      brochure: "Risalah Syarikat",
      calendar: "Kalendar",
      banner: "Sepanduk & Bunting",
      myOrders: "Pesanan Saya",
      staffPortal: "Portal Staf",
      loginRegister: "Daftar / Log Masuk",
      logout: "Log Keluar",
      demoSwitcher: "Peranan Demo Interaktif:",
      resetDemo: "Tetapkan Semula Data",
    },
    roles: {
      guest: "Pelawat (Belum Log Masuk)",
      customer: "Pelanggan (Ahmad Faiz - Kopi Kita)",
      admin: "Staf: Admin (Nurul Huda)",
      design: "Staf: Pereka Grafik (Jason Tan)",
      accounts: "Staf: Akaun & Kewangan (Siti Sarah)",
    },
    hero: {
      badge: "Baharu — Reka letak AI dalam BM, English & 中文",
      title: "Reka. Semak.\nCetak dengan sempurna.",
      subtitle:
        "Kad perniagaan, risalah, kalendar 2027 dan sepanduk — direka dalam pelayar, disemak hingga ke milimeter dan dijejak dari mesin cetak ke pintu anda.",
      ctaStudio: "Mula mereka",
      ctaTrack: "Jejak pesanan",
      stat1Label: "Ekspres 24 jam di Lembah Klang",
      stat2Label: "Offset Heidelberg & HP Indigo",
      stat3Label: "CMYK 300 DPI dengan bleed 3 mm",
      stat4Label: "Invois sedia SST dalam RM",
    },
    services: {
      sectionTitle: "Pilih apa yang anda cetak.",
      sectionSubtitle:
        "Mula dengan templat pilihan, biar AI menyusunnya dalam tiga bahasa, atau mula dengan kanvas kosong sedia cetak.",
      startingFrom: "Dari",
      chooseStore: "Ubah suai",
      generateAi: "Jana dengan AI",
      startBlank: "Kanvas kosong",
      customDimensions: "Pelbagai Sisi & Saiz Tersuai",
      visitingCardDesc:
        "Saiz Standard MY 90×54mm, Petak 65×65mm atau tersuai. Kanvas 2-sisi interaktif dengan Art Card 260gsm/310gsm, Laminasi Matte, Emas & Spot UV.",
      brochureDesc:
        "Risalah A4 Lipat Dua, Lipat Tiga (DL), dan Profil Korporat A3. Editor halaman Luar & Dalam interaktif dengan garisan lipatan pada Art Paper 128gsm.",
      calendarDesc:
        "Kalendar Meja & Dinding Wire-O 2027 lengkap dengan Cuti Umum Persekutuan/Negeri Malaysia, Cuti Sekolah, tarikh Hijrah & Lunar.",
      bannerDesc:
        "Bunting Roll-Up (2×6 kaki), Sepanduk Tarpaulin Luar (8×4 kaki), dan X-Stand dengan penanda lubang eyelet serta dakwat tahan cuaca UV.",
    },
    studio: {
      title: "Studio Rekaan",
      subtitle:
        "Ubah suai ukuran, tukar antara sisi Depan & Belakang / Halaman Dalam, seret elemen pada kanvas, atau jana rekaan automatik dengan AI.",
      modeStore: "Templat",
      modeAi: "AI",
      modeBlank: "Kosong",
      dimensions: "Dimensi & Saiz Cetakan",
      activeSide: "Sisi Kanvas / Halaman",
      bothSidesPreview: "Pratonton Semua Sisi",
      singleSideEdit: "Editor Kanvas Interaktif",
      bleedGuide: "Garisan Bleed 3mm & Zon Selamat",
      gridLines: "Pembaris & Grid",
      addText: "+ Lapisan Teks",
      addBadge: "+ Lencana Logo",
      addQr: "+ Kod QR DuitNow / Web",
      addShape: "+ Bentuk Grafik",
      addCalendarGrid: "+ Grid Kalendar MY 2027",
      addContactBlock: "+ Blok Alamat MY",
      addPhoto: "+ Foto Percuma",
      freePhotos: "Foto percuma · lesen Unsplash, sesuai untuk cetakan",
      aiTitle: "Penjana Susun Atur Cetakan AI (BM / EN / 中文)",
      aiCompanyLabel: "Nama Syarikat / Jenama",
      aiTaglineLabel: "Slogan / Perkhidmatan Utama",
      aiContactLabel: "Telefon, E-mel & Lokasi Malaysia",
      aiIndustryLabel: "Sektor Industri Malaysia",
      aiStyleLabel: "Gaya Visual & Tema Warna",
      aiGenerateBtn: "Jana Rekaan AI Pelbagai Sisi",
      aiGenerating: "Menjana Susun Atur Vektor CMYK...",
      inspectorTitle: "Panel Kawalan Elemen & Spesifikasi Cetakan",
      elementContent: "Teks Utama / Label",
      subContent: "Teks Sokongan / Baris Kedua",
      fontSize: "Saiz Fon (px)",
      fontWeight: "Ketebalan Fon",
      textColor: "Warna Teks",
      bgColor: "Warna Latar Kotak",
      canvasTheme: "Warna Latar Sisi & Corak Batik/Geometri",
      paperStock: "Jenis Kertas / Bahan",
      finishing: "Kemasan & Laminasi",
      quantity: "Kuantiti Cetakan (unit)",
      estimatedTotal: "Anggaran Jumlah (termasuk 6% SST)",
      saveDesignBtn: "Simpan Ke Rekaan Saya",
      submitOrderBtn: "Hantar Pesanan Ke Kilang",
      sendAdminReviewBtn: "Hantar Ke Admin Untuk Semakan",
      deleteElement: "Padam Elemen",
      duplicateElement: "Salin Elemen",
    },
    customer: {
      portalTitle: "Pesanan anda",
      portalSubtitle:
        "Jejak setiap peringkat percetakan dan penghantaran dari serahan rekaan hingga tiba di lokasi anda, lihat pesanan lalu, dan urus rekaan AI anda.",
      tabTimeline: "Garis Masa & Jejak Pesanan",
      tabPreviousOrders: "Sejarah Pesanan & Tempah Semula",
      tabMyDesigns: "Rekaan Tersimpan & Dijana AI",
      tabNewOrder: "Buat Pesanan Cetakan Baharu",
      loginTitle: "Log Masuk Pelanggan",
      registerTitle: "Daftar Akaun Syarikat / PKS",
      stage1: "1. Rekaan Dihantar",
      stage2: "2. Semakan Pra-Cetak & Admin",
      stage3: "3. Cetakan Offset / Digital",
      stage4: "4. Kemasan & Pemotongan",
      stage5: "5. Kawalan Kualiti & Bungkusan",
      stage6: "6. Dalam Penghantaran",
      stage7: "7. Telah Diterima",
      trackTimelineHeader: "Aliran Penuh Peringkat Pengeluaran & Penghantaran",
      reorderBtn: "Tempah Semula Segera",
      editInStudioBtn: "Sunting Dalam Studio",
      orderWithDesignBtn: "Buat Pesanan Dengan Rekaan Ini",
      createNewOrderBtn: "Hantar Pesanan Baharu",
    },
    staff: {
      portalTitle: "Operasi cetakan",
      roleAdmin: "Peranan Admin (Operasi & Kawalan Penuh)",
      roleDesign: "Peranan Pereka (Studio DTP & Semakan Admin)",
      roleAccounts: "Peranan Akaun (Invois, Sebut Harga & Jualan)",
      adminOrders: "Semua Pesanan & Kawalan Peringkat",
      adminStaff: "Direktori Staf & Syif",
      adminCalendar: "Kalendar Kerja Kilang",
      adminEquipment: "Peralatan & Mesin Cetak",
      adminInventory: "Inventori Kertas & Dakwat",
      adminReviews: "Kelulusan Rekaan Pereka",
      designQueue: "Barisan Tugasan Rekaan Pelanggan",
      designComposer: "Cipta & Hantar Rekaan Ke Admin",
      designSubmittedList: "Senarai Serahan Semakan Admin",
      accountsOverview: "Ringkasan Jualan & Kewangan",
      accountsQuotations: "Pengurusan Sebut Harga (Quotation)",
      accountsInvoices: "Invois Cukai & Pembayaran",
      currentMonthSales: "Jualan Bulan Semasa (Okt 2026)",
      totalAnnualSales: "Jumlah Jualan Tahunan (2026)",
      outstandingReceivables: "Invois Belum Selesai (Tunggakan)",
      sstCollected: "Cukai SST 6% Terkumpul",
    },
  },
  zh: {
    brandName: "CetakPro 印达大马",
    brandTagline: "马来西亚一体化商业胶印与数码印刷管理系统",
    nav: {
      home: "首页",
      visitingCard: "商业名片",
      brochure: "企业宣传册",
      calendar: "台历与挂历",
      banner: "横幅与易拉宝",
      myOrders: "我的订单",
      staffPortal: "员工门户",
      loginRegister: "注册 / 登录",
      logout: "退出登录",
      demoSwitcher: "互动演示角色切换：",
      resetDemo: "重置演示数据",
    },
    roles: {
      guest: "访客（未登录）",
      customer: "客户（Ahmad Faiz - Kopi Kita 咖啡）",
      admin: "员工：管理员 Admin（Nurul Huda）",
      design: "员工：设计师 Design（Jason Tan）",
      accounts: "员工：财务 Accounts（Siti Sarah）",
    },
    hero: {
      badge: "全新 — AI 中英马三语排版",
      title: "设计、校样、印刷，\n一气呵成。",
      subtitle:
        "名片、宣传册、2027 年台历与横幅——在浏览器中设计，精确到毫米的校样，从印刷机到您门口全程可追踪。",
      ctaStudio: "开始设计",
      ctaTrack: "追踪订单",
      stat1Label: "巴生谷 24 小时加急",
      stat2Label: "海德堡胶印 & HP Indigo",
      stat3Label: "300 DPI CMYK · 3 mm 出血",
      stat4Label: "RM 计价 · SST 正式发票",
    },
    services: {
      sectionTitle: "选择您要印刷的产品。",
      sectionSubtitle:
        "从精选模板开始，让 AI 以三种语言自动排版，或从可直接付印的空白画布起步。",
      startingFrom: "起价",
      chooseStore: "自定义",
      generateAi: "AI 生成",
      startBlank: "空白画布",
      customDimensions: "支持多面排版与自定义尺寸",
      visitingCardDesc:
        "大马标准 90×54mm、方形 65×65mm 或自定义尺寸。支持正反双面交互编辑，可选 260gsm/310gsm 铜版卡纸、哑膜、烫金与局部 UV。",
      brochureDesc:
        "A4 对折页、A4 荷包/三折页 (DL) 及 A3 企业画册。支持封面封底外跨页与内页分栏交互设计，自带折线参考线。",
      calendarDesc:
        "2027 马来西亚桌面三角台历与铁圈挂历，内置马来西亚联邦与州属公共假期、学校假期、农历及回历标记。",
      bannerDesc:
        "室内外易拉宝 (2×6 尺)、户外加厚刀刮布横幅 (8×4 尺) 及 X展架，带打孔扣眼标记与防晒防水 UV 喷绘工艺。",
    },
    studio: {
      title: "设计工作室",
      subtitle:
        "自由调整物理尺寸、切换正反面/内外跨页、在画布上拖拽缩放图层，或使用 AI 一键生成大马商业排版。",
      modeStore: "模板",
      modeAi: "AI 生成",
      modeBlank: "空白",
      dimensions: "物理尺寸与规格",
      activeSide: "当前画布面 / 页面",
      bothSidesPreview: "双面/全页总览",
      singleSideEdit: "交互式单面编辑",
      bleedGuide: "3mm 出血线与安全区",
      gridLines: "标尺与网格",
      addText: "+ 添加文字层",
      addBadge: "+ 品牌徽章",
      addQr: "+ DuitNow / 网站二维码",
      addShape: "+ 装饰色块",
      addCalendarGrid: "+ 2027大马日历表",
      addContactBlock: "+ 大马地址栏",
      addPhoto: "+ 免费图片",
      freePhotos: "免费图片 · Unsplash 授权，可用于印刷",
      aiTitle: "AI 智能印刷排版生成器（支持 中 / 英 / 巫）",
      aiCompanyLabel: "公司 / 品牌名称",
      aiTaglineLabel: "品牌口号 / 主营业务",
      aiContactLabel: "电话、邮箱与马来西亚地址",
      aiIndustryLabel: "所属行业领域",
      aiStyleLabel: "视觉风格与配色方案",
      aiGenerateBtn: "AI 生成正反/多面完整排版",
      aiGenerating: "正在合成 CMYK 矢量印刷排版...",
      inspectorTitle: "图层属性与印刷工艺报价",
      elementContent: "主标题 / 文字内容",
      subContent: "副标题 / 次行文字",
      fontSize: "字号大小 (px)",
      fontWeight: "字体粗细",
      textColor: "文字 / 前景颜色",
      bgColor: "背景填充色",
      canvasTheme: "画布底色与峇迪/几何底纹",
      paperStock: "纸张 / 喷绘材质",
      finishing: "表面后道工艺",
      quantity: "印刷数量 (份/张)",
      estimatedTotal: "预估印刷总价（含 6% SST）",
      saveDesignBtn: "保存到我的设计库",
      submitOrderBtn: "提交印刷订单",
      sendAdminReviewBtn: "发送给管理员审核",
      deleteElement: "删除当前图层",
      duplicateElement: "复制图层",
    },
    customer: {
      portalTitle: "我的订单",
      portalSubtitle:
        "实时查看从设计提交、印前审稿、上机印刷、覆膜裁切到物流签收的完整时间轴，管理您的 AI 生成作品与历史复购。",
      tabTimeline: "实时印刷进度与时间轴",
      tabPreviousOrders: "历史订单与一键复购",
      tabMyDesigns: "我的保存与 AI 设计",
      tabNewOrder: "创建新印刷订单",
      loginTitle: "客户登录",
      registerTitle: "注册大马企业 / 个人账户",
      stage1: "1. 设计稿已提交",
      stage2: "2. 印前检查与主管审核",
      stage3: "3. 胶印 / 数码上机印刷",
      stage4: "4. 覆膜、烫金与裁切装订",
      stage5: "5. 成品品检与打包",
      stage6: "6. 物流派送中",
      stage7: "7. 客户已签收",
      trackTimelineHeader: "印刷生产与物流交付全节点时间轴",
      reorderBtn: "一键复购此单",
      editInStudioBtn: "在工作台中编辑",
      orderWithDesignBtn: "使用此设计下单印刷",
      createNewOrderBtn: "立即提交新印刷订单",
    },
    staff: {
      portalTitle: "印务运营",
      roleAdmin: "管理员 Admin（全局订单、排期、设备与库存）",
      roleDesign: "设计师 Design（印前完稿与提交主管审核）",
      roleAccounts: "财务 Accounts（报价单、税务发票与营收统计）",
      adminOrders: "全部订单与工序推进",
      adminStaff: "员工名册与排班",
      adminCalendar: "车间生产日历",
      adminEquipment: "印刷机台与设备监控",
      adminInventory: "纸张与油墨库存",
      adminReviews: "设计师稿件审核台",
      designQueue: "待处理客户设计工单",
      designComposer: "新建设计并提交主管审核",
      designSubmittedList: "已提交审核记录",
      accountsOverview: "当月营收与财务总览",
      accountsQuotations: "报价单管理 (Quotations)",
      accountsInvoices: "税务发票管理 (Invoices)",
      currentMonthSales: "当月营业额 (2026年10月)",
      totalAnnualSales: "本年度累计总营收 (2026)",
      outstandingReceivables: "待收账款 (未付发票)",
      sstCollected: "已代征 6% SST 销售与服务税",
    },
  },
};
