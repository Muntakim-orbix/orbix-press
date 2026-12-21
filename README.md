# CetakPro Malaysia — Interactive Press Management System (Next.js + Tailwind CSS)

An interactive frontend web application built with **Next.js** and **Tailwind CSS** tailored for the **Malaysian commercial printing press market (`MYR / RM`)** with live **English (`EN`)**, **Bahasa Melayu (`BM`)**, and **Chinese (`中文`)** localization.

## Quick Start

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

## Included Modules & Features

1. **Multilingual & Malaysian Market Context**:
   - Instant language switcher (`EN` | `BM (Melayu)` | `中文`) in the top bar.
   - Malaysian Ringgit (`RM`) pricing, 6% SST tax calculation, Malaysian public/school holiday calendar presets, and local logistics (Lalamove Klang Valley, PosLaju, GDEX).
   - 1-click **Interactive Demo Role Switcher** in the top bar (`Customer`, `Staff: Admin`, `Staff: Design`, `Staff: Accounts`, `Guest`).

2. **Welcoming Landing Page & Hero**:
   - Commercial printing hero showcase with live press floor status and quick launch buttons.
   - Top navigation menu for **Visiting Card**, **Company Brochures**, **Calendar**, **Banner**, **My Orders** (when logged in), **Staff Portal**, and **Register / Login**.

3. **Interactive Design Studio & Multi-Side Canvas (All 4 Products)**:
   - Supports **Visiting Cards** (`90×54mm`, `65×65mm`, `85×48mm`), **Company Brochures** (`A4 Tri-Fold DL`, `A4 Bi-Fold`), **Calendars** (`2027 MY Desk Tent`, `Wall Wire-O`), and **Banners** (`8×4 ft Outdoor Tarpaulin`, `2×6 ft Roll-Up Bunting`).
   - **3 Creation Modes** per product:
     - **Choose from Store**: Pre-built Malaysian corporate, F&B, healthcare, and festive templates.
     - **Generate using AI**: Interactive AI layout synthesizer generating front & back / multi-side layouts based on company details, Malaysian industry sector, language mode, and style palette.
     - **Blank Canvas**: Clean dimension-calibrated canvas with `3mm Bleed` & `Safe Zone` guides.
   - **Interactive Canvas Tools**: Custom width/height (`mm`), Front/Back/Inside spread switcher, side-by-side preview, drag-and-drop layer positioning, QR code blocks, 2027 Malaysian holiday calendar grid, fold-line guides, brass eyelet markers, and live `RM` order pricing.

4. **Customer Portal (`My Orders` & Login/Register)**:
   - **7-Stage Order Timeline Tracker**: Track works from `1. Design Submitted` → `2. Pre-Press & Admin Review` → `3. Offset/Digital Printing` → `4. Finishing & Cutting` → `5. QC & Packaging` → `6. Out for Delivery` → `7. Received`.
   - **Previous Orders**: View order history and trigger one-click reorders.
   - **My Saved & AI Designs**: Inspect AI-generated and custom-saved designs, reopen in the Studio, or create new print orders.

5. **Staff Portal (3 Role Workspaces)**:
   - **Admin Role**: Manage all orders and advance production stages, approve/reject Designer submissions, view staff shifts, manage the press work calendar, monitor printing press equipment (`Heidelberg Offset`, `HP Indigo`, `Roland Large Format`, `Duplo Spot UV`, `Polar Cutter`), and restock paper/ink inventory.
   - **Design Role**: View customer design queue, compose DTP pre-press designs with CMYK 300 DPI & 3mm bleed verification, and submit designs to Admin for review.
   - **Accounts Role**: View Current Month Sales (`RM`), Total Annual Sales (`RM`), Pending Receivables, and 6% SST collected; create & send corporate quotations (`RM`), convert quotes to invoices, and mark invoices as paid.
