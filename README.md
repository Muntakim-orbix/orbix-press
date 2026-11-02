# The Press — connected print workspace

Next.js, React, Tailwind CSS and Three.js. A customer design studio connected to the print company's ERP and CRM: orders, production, stock, purchasing, equipment, people, payroll and finance.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. There is no sign-in screen: the workspace opens as the administrator, and the **View as** menu in the top bar switches between people and roles. Each switch issues a real session for that account, so the server still enforces that role's permissions:

| Account | Permissions |
| --- | --- |
| client@press.demo, client2@press.demo | Own private designs, submit orders, track own orders |
| designer@press.demo | Studio, artwork approval, production visibility, CRM |
| production@press.demo | Approved production transitions, inventory, purchasing, equipment, CRM |
| accounts@press.demo | Invoices, expenses, payroll approval and payment, read-only stock and purchasing, CRM |
| hr@press.demo | Employees, leave, payroll preparation (no orders, CRM, stock or expenses) |
| admin@press.demo | All staff operations, team invites, account enable/disable, audit log |

Clients cannot access ERP/CRM data through the API. Staff actions are authorized on the server. This is a print module within an ERP shell, with internal CRM, inventory, billing and production workflows; no external ERP has been connected.

## ERP modules

Staff navigation is grouped into Operations, Stock & production, People, Finance and Administration. Each person sees only the groups their role can read; the API applies the same rules (`access` in [src/lib/erp-model.ts](src/lib/erp-model.ts)). Administrators add team members and clients with a role from Team & access; new people appear in the View as menu straight away.

- **Inventory.** 24 seeded press materials across paper and board, wide-format media, inks and toners, plates, finishing, packaging and maintenance supplies. Each has a SKU, location, reorder level and weighted-average unit cost. Staff can receive, issue or record a stock count. Every movement is kept in a ledger, and stock can never go negative.
- **Material draw.** When a job moves into Printing, its bill of materials (sheets by imposition plus ~5% waste, laminate, plates, banner media, stands, binding) is issued from stock and the press is booked. Short stock, or a press that is down or under maintenance, blocks the move without changing anything.
- **Purchasing.** Suppliers and purchase orders, whose totals are calculated on the server. Receiving an order adds stock, updates the average cost and creates an unpaid supplier bill in Expenses. An order can be received or cancelled only once.
- **Equipment.** An asset register with status, impression counts and service intervals. Logging maintenance updates the service date, and any cost becomes an unpaid bill.
- **Employees and leave.** Employee records with department, position, employment type, salary, allowance and annual-leave balance. Approving annual leave checks and deducts the balance; approved unpaid leave is deducted in that month's payroll.
- **Payroll.** HR prepares a monthly run (one per month) and can adjust overtime, bonus and PCB/other deductions while it is a draft. Someone other than the preparer, from accounts or admin, approves it and then records payment. Payment posts salary and employer-contribution expenses. EPF, SOCSO and EIS are **simplified estimates** (see the footnote on the Payroll screen); verify them against official KWSP/PERKESO tables and enter PCB before paying real staff.
- **Expenses.** A ledger by category and payment status, with a monthly profit and loss against invoiced sales, spending by category and outstanding bills.

The staff overview shows a role-specific "Needs attention" list: proofs to approve, low stock, late purchase orders, unavailable or overdue machines, leave to review, payroll to approve or pay, and unpaid bills.

## Interface and accessibility

The refined interface uses system typography, white/black appearance, a spacious inspector that can be hidden, a canvas that fits tall and landscape products, touch navigation, and restrained motion. Command/Control K opens workspace navigation; Command/Control S saves; undo/redo is available in the canvas toolbar. Unsaved changes are protected when leaving the studio. Dialogs contain keyboard focus and restore it when closed.

The artwork contrast assistant measures sRGB text/background contrast and can choose a clearer text color. Three.js proofs model each product: a business card lifting off its stack and turning to its back; a tri-fold brochure unfolding to the inside spread and turning to its back cover; a desk calendar on a tent stand with wire-O binding, pages curling over the top through the year's months (public holidays marked) and a printed back board; a roll-up banner unrolling from its cassette. Motion autoplays and loops. Drag to turn (with momentum), scroll or pinch to zoom, double-click to reset; play/pause, a timeline slider, chapter steps, arrow keys, +/−, Space and Home are available. Choosing Front or Back in the studio moves the proof to that side, and edits repaint the print without restarting the motion. Lighting uses soft shadows, a studio environment and neutral tone mapping to keep printed colours close to the artwork; these are proofs, not colour-managed CMYK previews. Rendering pauses in hidden tabs and off-screen, and nothing autoplays with reduced motion. Reduced motion, higher contrast, and reduced transparency preferences are respected. These implementations do not constitute a full accessibility certification; manual VoiceOver and device testing remain required.

See [design direction](docs/DESIGN_DIRECTION.md). `npm run test:contrast` (Node 22.18+) checks core theme colors and the contrast assistant.

## Design editor

The studio is a layered, Canva-style editor ([src/components/editor](src/components/editor)) shared by every product. Each product has real pages ([src/lib/design-model.ts](src/lib/design-model.ts)):

| Product | Pages |
| --- | --- |
| Business cards | Front, Back |
| Tri-fold brochure | Outside (inside flap · back cover · front cover) and Inside, with fold guides and panel labels |
| Desk calendar | Cover, January–December (live month grids with Malaysian public holidays), Back |
| Roll-up banner | Front |

- **Design:** product switcher and three starter templates per product (Photo story, Bold type, Quiet minimal).
- **Elements:** rectangles, rounded rectangles, circles, triangles, stars, hexagons, hearts, lines, arrows, photo frames (rectangle, rounded, circle) and, for calendars, month grids.
- **Text:** heading, subheading and body presets plus font pairings. Fonts are system font stacks, so nothing loads from outside the app.
- **Photos:** the self-hosted, Unsplash-licensed library with search and categories. Click to add, click with an image selected to replace it, or drag onto the page or into a frame.
- **Uploads:** JPEG, PNG or WebP, by button or drag and drop. Images are resized to 2,400 px and re-encoded in the browser (removing EXIF and location data), and the server checks file signatures. Limits: 6 MB per file, 60 per person, 150 MB in total. Uploads are private to the uploader and staff.
- **Background, Layers:** page colour and swatches; a layer list with show/hide, lock and ordering.
- **Canvas:** select, move, resize (corners keep photo proportions and scale text; Shift frees them), rotate (snaps to 15°), snapping guides to page, panel and layer edges and centres, double-click text to edit in place, and a contextual toolbar (font, size, weight, colour, style, alignment, spacing; fill and outline; fit, frame shape, corner radius, crop position, flip; opacity, rotation, order, duplicate, lock, delete).
- **Keyboard:** arrows nudge (Shift ×10), ⌘D duplicate, ⌘C/⌘V copy and paste, `[` `]` order, ⌫ delete, Enter edits text, Esc deselects, ⌘Z/⇧⌘Z undo and redo. Each gesture is a single undo step.
- **3D proof** paints the same pages, photos included, onto the 3D models. Staff see an order's pages in its tracking dialog.

Saved designs are validated layer by layer on the server ([src/lib/design-validate.ts](src/lib/design-validate.ts)): known layer types and fields only, bounded numbers, hex colours, a font allowlist, at most 80 layers per page, and images only from the library or the saver's own uploads (staff may reuse any upload). Designs saved in the earlier words-and-colours format are converted on load. The editor is a layout tool: it does not produce CMYK separations or print-ready PDFs.

## Design and order flow

Choose a product, design its pages in the layered editor, inspect the Three.js proof, save and submit a print order. Prices are calculated on the server. Orders store a design snapshot and begin with an unpaid invoice. A designer/admin must approve artwork before production advances. Production follows seven fixed stages. Clients receive refreshed order progress every 15 seconds.

There are no design download/export APIs or controls. Previews are watermarked and printing the app is hidden. Browser rendering cannot prevent screenshots or developer-tool capture. The editor composes text, shapes and photos; it does not provide freeform vector drawing, CMYK separation or print-ready production file generation. Payment recording is manual; no gateway is connected. Standard product prices are demo estimates, not tax or shipping calculations.

## Temporary storage and deployment

Users, salted password hashes, session-token hashes, designs, orders and operational records are held in server memory. Restart clears edits. Sessions expire after eight hours and are revoked on logout/account disable. Business data and credentials are not stored in browser storage; only appearance is stored there. Use a single server process for this temporary implementation.

Seeded demo accounts and the View as role switcher are blocked under `NODE_ENV=production` unless `PRESS_ENABLE_DEMO=true` is explicitly set; with it set, anyone who can reach the site can act as any role. Do not enable demo accounts for real customer data. Before real deployment, replace seeded identities and the in-memory repositories with provisioned accounts, persistent tenant-scoped storage, distributed session/rate-limit infrastructure, account recovery/MFA, durable audits and backups.

## Verification

```sh
npm run check
npm run build
# Against a running local development server:
npm run test:security
# Alternate port:
PRESS_TEST_URL=http://127.0.0.1:3010 npm run test:security
```

The integration script creates temporary test records and checks auth, cookie flags, role denial, client isolation, cross-origin mutation denial, validation, authoritative pricing, prepress approval, payment duplication, stock bounds, revocation, logout and login throttling. Its account checks cover invites (admin only, no unknown roles, no duplicate emails), signing in with the one-time password, and password change with session revocation. Its ERP checks cover per-role read isolation (salaries, expenses and stock), role denial on every module, input validation, server-computed purchase totals, single receipt of purchase orders, payroll preparer/approver separation, draft-only payroll edits, single payroll payment and expense posting, the annual-leave balance, material draw on printing, and blocking a down press. Fixture keys are unique per run, so the suite can be repeated against one server; restart the dev server to clear its fixtures.

See [implementation plan](docs/IMPLEMENTATION_PLAN.md) and [security review](docs/SECURITY_REVIEW.md).
