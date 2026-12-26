# SIMS – Student Information Management System

**Secure, role-based student records portal**

SIMS – Student Information Management System is a full-stack college portal built with Node.js, Express, and MongoDB Atlas. It demonstrates secure authentication, role-based access control (RBAC), MongoDB/Mongoose schema modeling, transaction handling, protected MongoDB-backed photo uploads, Node.js streaming CSV export, and a responsive Vanilla HTML/CSS/JS frontend with strict Content Security Policy (CSP) protections.

---

## Features

- **Distinct Portal Personalities**: **Campus Fresh** powers the public landing page, aurora auth cards, student portal, and faculty directory (warm paper `#f6f4ee`, deep teal `#0f766e`, coral `#fb7185`, sun `#f59e0b`, `Plus Jakarta Sans` display headings + `Inter` body), while **Command Center** powers `/admin.html` (`#eef0f3` / `#0b0d10` canvas, `#101216` charcoal sidebar, `#f59e0b` amber active indicators, dense `6px/8px` radii, 1px borders, and `JetBrains Mono` telemetry metrics).
- **Role-Based Portals**: Dedicated dashboards for **Student** (hash-routed profile hub with cover header, `Overview / Academic / Contact / Account` tabs, Completeness Ring, Edit Profile, Photo Upload, Announcements, Login Activity, Change Password, and Printable Digital ID Card), **Faculty** (read-only directory with slide-over detail drawer & announcements composer), and **Admin** (Command Center shell with Overview 14-day analytics, live login feed, Students directory with inline hover actions & 3-tab drawer, Users governance, Faculty onboarding, Announcements, two-column Export, and Security Log).
- **Design, Motion & Accessibility**: Light and dark mode (`[data-theme="dark"]` cascading across both personalities), `Ctrl/Cmd+K` Command Palette (with live student search for staff), Command Center keyboard shortcuts (`/`, `g o/s/u/f/a/x/l`, `?`), notification bell unread tracking, live password-strength meter, skeleton loading shimmers, toast notifications, ghost-free sequential `swapView()`, and `prefers-reduced-motion` disablement.
- **Role-Scoped Announcements & Analytics**: `Announcement` model with `all|students|faculty` audience scoping, author ownership enforcement, and pinned ordering; extended `GET /api/admin/stats` (`registrationsByDay`, `previousPeriod` deltas, department distribution, recent registrations); and `GET /api/admin/activity` providing filterable login telemetry with 14-day stacked success/failed trends.
- **Secure Authentication**: `bcrypt` password hashing in Mongoose pre-save hooks, constant-time timing mitigation with a dummy bcrypt check on unknown emails, HS256 JWT tokens, and active-status verification on every authenticated request.
- **Audit Logging**: Every login attempt (success or failure, including IP address and timestamp) is recorded in `LoginActivity` without storing passwords or tokens.
- **Input Validation & Injection Defense**: Strict type checking (rejecting objects/arrays to block NoSQL operator injection), whitelisted fields, regex-escaped search queries, ObjectId validation, and field-level error responses.
- **Protected MongoDB Photo Storage**: Multer 2.x memory storage (`multer.memoryStorage()`) with 2 MB size cap, MIME filter + magic-byte signature verification (JPEG, PNG, WebP only; SVG rejected), persistent `StudentPhoto` MongoDB storage, atomic `Student` + `StudentPhoto` transactional updates/deletes, and authenticated image serving with `ETag` caching.
- **Streaming CSV Export**: Mongoose aggregation cursor wrapped in a Node.js `Readable` stream, piped through a `Transform` stream into the HTTP response with CSV escaping and formula-injection neutralization (`=`, `+`, `-`, `@`).
- **Central Error Handling & Security Headers**: `asyncHandler`, `notFoundHandler`, `errorHandler`, `helmet` strict CSP (no inline scripts/styles/handlers), `express-rate-limit`, and `10kb` JSON payload limit.

---

## Technology Stack

- **Runtime & Backend**: Node.js (18+; 20/22 LTS recommended; verified on v26.15.0), Express.js 4.x (CommonJS), `compression`
- **Database & ODM**: MongoDB Atlas, Mongoose 8.x
- **Security**: `bcrypt`, `jsonwebtoken`, `helmet`, `express-rate-limit`, `dotenv`
- **File Handling & Streams**: `multer` 2.x (`memoryStorage`), Node built-in `stream`
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Fetch API (same-origin, zero frameworks)
- **Development & Testing**: `nodemon`, Postman (`npx newman`)

---

## Folder Structure

```text
SIMS/
├── config/
│   └── db.js                   # Cached MongoDB Atlas connection (db: campusconnect) with error diagnostics
├── models/
│   ├── User.js                 # User schema (name, email, hashed password, role, isActive) & comparePassword()
│   ├── Student.js              # Student profile schema linked 1-to-1 with User + unique registrationNo
│   ├── StudentPhoto.js         # Binary profile photo schema (Buffer, contentType, size) linked 1-to-1 with Student
│   ├── LoginActivity.js        # Audit log schema for all login attempts (success/failed + IP)
│   ├── CampusImage.js          # Campus showcase photo metadata (title, filePath, mimeType, size, isActive, sortOrder)
│   ├── ShowcaseConfig.js       # Partner marquee ticker configuration document
│   └── Announcement.js         # Campus announcement schema (title, body, audience, pinned, author ref)
├── controllers/
│   ├── authController.js       # Registration (transaction + fallback), login, /me, logout, change-password, /activity, validators
│   ├── studentController.js    # Student self-profile, cover selection, admin/faculty list ($lookup), detail, admin update & delete
│   ├── adminController.js      # User list, faculty creation, role/status governance, stats/trends, security log activity, user activity, CSV export stream
│   ├── fileController.js       # In-memory magic-byte verification, MongoDB photo upsert, protected photo serving
│   ├── showcaseController.js   # Campus Showcase multi-photo upload/CRUD/streaming + Partner Marquee config handlers
│   └── announcementController.js # Audience-filtered list, role-bounded create, owner/admin update & delete
├── middleware/
│   ├── authMiddleware.js       # Verifies HS256 Bearer JWT and loads active user from MongoDB
│   ├── roleMiddleware.js       # allowRoles(...) RBAC guard returning 403 on unauthorized role
│   ├── uploadMiddleware.js     # Multer 2.x memoryStorage (profile photo 2 MB) & diskStorage (showcase up to 10×5 MB)
│   ├── errorHandler.js         # Maps Mongoose, JWT, Multer, JSON, and HTTP errors to clean JSON responses
│   └── notFoundHandler.js      # Returns 404 JSON for unmatched endpoints
├── routes/
│   ├── authRoutes.js           # /api/auth/* routes with rate limiting on /register and /login
│   ├── studentRoutes.js        # /api/students/* routes (/profile and /profile/cover declared before /:id)
│   ├── showcaseRoutes.js       # /api/showcase/* routes (campus photo uploads/streaming & /partners ticker)
│   ├── adminRoutes.js          # /api/admin/* routes guarded by authMiddleware + allowRoles('admin')
│   └── announcementRoutes.js   # /api/announcements/* routes with role & ownership guards
├── utils/
│   ├── asyncHandler.js         # Wraps async controllers to forward rejected promises to errorHandler
│   ├── csvStream.js            # Readable cursor wrapper, CSV Transform stream, formula injection sanitizer
│   ├── generateToken.js        # Signs HS256 JWT containing only { id, role }
│   └── helpers.js              # Input validation, pagination, magic-byte check, transaction fallback & stats cache
├── scripts/
│   ├── backfillFacultyMentors.js # Idempotent backfill creating Mentor profiles for existing faculty accounts
│   ├── makeExpiredToken.js     # Generates an already-expired HS256 token for Postman test #12
│   ├── migrateStudentCovers.js # Idempotent migration (--dry-run) moving Student.coverImage to User.coverImage
│   └── seedAdmin.js            # Seeds the sole admin account from ADMIN_* env variables safely
├── uploads/
│   ├── profile-photos/.gitkeep # Profile photo folder placeholder
│   └── showcase/.gitkeep       # Campus showcase upload directory (SHOWCASE_UPLOAD_DIR; ignored by git)
├── public/
│   ├── index.html              # SIMS landing page (gliding/rolling nav, hero, "Our team" strip, bento grid, role showcase, timeline, footer)
│   ├── login.html              # Split Sign-In portal with role highlights and admin password-reset guidance
│   ├── register.html           # Centered frosted aurora glass Student registration form with strength meter (never offers role)
│   ├── dashboard.html          # Student portal (campus photo/skyline cover + picker, editable contact, photo, partner marquee, announcements, ID card)
│   ├── faculty.html            # Read-only faculty student directory (excludes student addresses)
│   ├── admin.html              # Admin Command Center shell (Overview KPIs, Students, Users, Faculty, Announcements, Partner Showcase, Campus Showcase, Export, Security Log)
│   ├── css/style.css           # Tokens (--avatar-radius: 28%), rounded-rect icon buttons (40×40, 12px), nav glide/roll, CTA sweep, cover & marquee styles
│   ├── data/partners.json      # Editable "Our team" strip dataset ({ "name", "image" })
│   ├── js/
│   │   ├── config.js           # Single source of truth for sims_* client storage keys
│   │   ├── api.js              # Central Fetch wrapper, sessionStorage token, 401 redirect, Blob helpers, toasts
│   │   ├── ui.js               # Theme toggle, nav glide & roll motion, squircle avatars with light backdrop, sequential swapView(), command palette
│   │   ├── marquee.js          # Home page continuous "Our team" infinite loop marquee (transform-only, data-speed px/s)
│   │   ├── login.js            # Login form validation and role-based redirection
│   │   ├── register.js         # Registration client validation, live strength meter & API submission
│   │   ├── dashboard.js        # Student hash router, cover picker/parallax, completeness complete badge, partner marquee
│   │   ├── faculty.js          # Faculty directory filters, detail drawer, and announcements composer/feed
│   │   └── admin.js            # Command Center sidebar rail, Campus Showcase multi-upload/gallery, Partner Showcase, Security Log, CSV export
│   └── assets/
│       ├── fonts/              # Self-hosted Inter-Variable.woff2, PlusJakartaSans-Variable.woff2, JetBrainsMono-Variable.woff2 (OFL)
│       ├── partners/           # Folder for images referenced by public/data/partners.json
│       ├── favicon.svg         # SIMS graduation-cap SVG favicon
│       ├── icons.svg           # Single-file 1.75px-stroke SVG icon sprite
│       └── default-profile.svg # Soft teal silhouette avatar over mint gradient
├── postman/SIMS.postman_collection.json # Full Postman collection + test assertions (Folders 1–10)
├── .env.example                # Environment variable template (placeholders only)
├── .gitignore                  # Excludes node_modules, .env, and temporary upload artifacts
├── package.json                # Dependencies and scripts (start, dev, seed:admin)
├── package-lock.json           # Locked dependency tree
├── README.md                   # Project documentation
└── server.js                   # Express app setup, Helmet CSP, trust proxy, Vercel-compatible export, DB-first local startup
```

---

## Prerequisites

- **Node.js**: v18+ (v20 LTS or v22 LTS recommended)
- **npm**: v9+
- **MongoDB Atlas**: Free M0 cluster (or compatible MongoDB replica set / server)
- **Postman** (desktop app) or **Newman** (`npx newman`) for automated API testing

---

## Installation

```bash
npm install
```

Create your local `.env` file from the template:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

---

## MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and create a project and cluster (e.g., M0 Free Tier).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
   - If your password contains special characters (`@`, `:`, `/`, `?`, `#`, `%`), URL-encode them (for example, `@` -> `%40`).
3. Under **Network Access**, click **Add IP Address** and add your current IP (or `0.0.0.0/0` temporarily for college lab testing).
4. Click **Connect -> Drivers**, copy the connection string, and paste it into `MONGO_URI` in `.env`.
   - `config/db.js` explicitly passes `{ dbName: 'campusconnect' }` to `mongoose.connect`, ensuring the `campusconnect` database is always used even if the Atlas URI omits `/campusconnect`.

---

## Environment Variables

Configure `.env` (never commit `.env` or share secrets):

| Variable | Example / Default | Purpose |
|---|---|---|
| `PORT` | `5000` | HTTP port for Express server |
| `MONGO_URI` | *(Atlas URI)* | Required MongoDB connection string |
| `JWT_SECRET` | *(32+ char random string)* | Required HS256 signing key (minimum 32 characters enforced at startup) |
| `JWT_EXPIRES_IN` | `1d` | JWT lifetime (e.g., `1d`, `12h`) |
| `BCRYPT_SALT_ROUNDS` | `10` | Bcrypt cost factor (clamped safely to 4–14, default 10) |
| `ADMIN_NAME` | `SIMS Admin` | Initial admin display name for `seedAdmin.js` |
| `ADMIN_EMAIL` | `admin@sims.edu` | Initial admin login email for `seedAdmin.js` |
| `ADMIN_PASSWORD` | *(strong password)* | Initial admin password (8–72 chars, >=1 letter and >=1 digit) |
| `AUTH_RATE_LIMIT_MAX` | `100` | Max `/register` + `/login` requests per 15 min per IP |
| `SHOWCASE_UPLOAD_DIR` | `uploads/showcase` | Directory storing Admin-uploaded Campus Showcase cover photos |

For local boots, `server.js` exits immediately with a descriptive error if `MONGO_URI` or `JWT_SECRET` is missing, or if `JWT_SECRET` is shorter than 32 characters. In serverless deployments (Vercel), environment validation and cached database initialization run automatically per cold start.

---

## Admin Seeding

Admin accounts can only be created via `scripts/seedAdmin.js`:

```bash
npm run seed:admin
```

Behavior:
- Reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`.
- Hashes the password with `bcrypt` via the `User` pre-save hook.
- Safe to run multiple times: if an admin with `ADMIN_EMAIL` already exists, it logs a notice and makes no changes.
- Refuses to promote an existing `student` or `faculty` account using `ADMIN_EMAIL`.
- Always closes the MongoDB connection cleanly on exit.

---

## Starting the Server

```bash
# Development mode (auto-reload with nodemon)
npm run dev

# Production / standard start
npm start
```

The server validates environment variables, connects to MongoDB Atlas first, and only then starts listening on `PORT` (default `5000`).

Verify health:

```bash
curl http://localhost:5000/api/health
```

---

## Frontend Pages

All static frontend files are served from `public/` on the same origin:

- `/index.html` – Sticky scroll-border glass header, Campus Fresh hero (`"Your campus identity, in one place."`) with floating 3-card preview composition, asymmetric 12-column Bento feature grid, interactive Role Showcase tabs (comparing Campus Fresh vs dark Command Center), scroll-drawn 3-step timeline, deep-teal Security band, CTA banner, and 4-column footer.
- `/login.html` – Centered frosted aurora glass sign-in card over animated teal/coral/sun mesh with floating mini-cards (`Digital Campus ID`, `Live RBAC Guard`), show/hide password toggle, and role-based redirection.
- `/register.html` – Centered frosted aurora glass registration card over animated mesh with Personal / Academic / Security groups, real-time password-strength meter + rules checklist, and Student-only registration.
- `/dashboard.html` – Hash-routed Campus Fresh Student portal (`#home` balanced grid replacing Edit Profile with **Results**, alongside **Basic Details**, **Photo**, **Services**, **Calendar**, **Events**, **Contact Mentors**, **Fee**, **Announcements**, **Login Activity**, **Security**, and featured **Digital ID Card** + **Campus Hiring & Partner Network** marquee; `#basic-details` cover-header Profile page with inline skyline or campus photo cover, icon-only pencil cover picker trigger, borderless `Back to Dashboard` button, sliding-underline tabs, copy chips, and completeness badge; `#results` GPA/marksheet view; `#services` request portal; `#calendar` interactive monthly calendar; `#events` seat-limited registration cards; `#mentors` directory & messaging; `#fee` invoices, payment reference submission, & official receipt modal; `#edit-profile`; `#photo`; `#announcements`; `#activity`; `#security`; `#id-card`), notification bell, and `Ctrl/Cmd+K` Command Palette.
- `/faculty.html` – **Faculty Mentor** portal sharing Campus Fresh tokens with searchable, filterable, sortable, paginated student directory, slide-over read-only detail drawer (home address omitted), a dedicated **Mentorship** workspace (`#mentorship` to customize `My Mentor Card` and reply/resolve student inquiries scoped to the logged-in faculty member), and role-scoped announcements composer/feed.
- `/admin.html` – Command Center operations portal (`248px` charcoal `#101216` sidebar expanded on `>=1280px`, collapsible `72px` icon rail, mobile off-canvas drawer) with:
  - **Overview**: 4 dark `#12151a` mono KPI cards with sparklines & 7-day deltas, live **Operations Queue** action cards (Pending Services, Fee Verifications, Mentor Inquiries, Upcoming Events with one-click deep links), 14/7-day SVG registrations line chart, active/inactive donut, proportional department bars, recent registrations, and Live Activity Feed.
  - **Students**: dense sticky-header table with row checkboxes, inline hover `View` action, filter chips, sort headers with `aria-sort`, compact/comfortable toggle, kebab menu, and 3-tab solid slide-over drawer featuring a live **Campus Snapshot** (`CGPA`, `Fee Due`, `Events / Svcs` plus one-click `Result` / `Issue Fee` deep-link buttons).
  - **Users / Faculty / Announcements / Partner Showcase / Campus Showcase**: segmented role tabs, protected admin/self locks, role & status governance (promoting a user or creating Faculty automatically provisions/syncs their `Mentor` record, with optional Mentor Department/Designation/Office fields in the Create Faculty modal), faculty card grid with **Mentor** badges, announcement composer, Partner Showcase marquee manager, and Campus Showcase backdrop photo gallery (`12` max).
  - **Academics & Desk (`Results`, `Services`, `Fee & Billing`)**: live sidebar action badges; publish/edit/delete individual semester results or bulk-import via `.csv` (automatically matching students by `registrationNo` or `email` with auto-GPA calculation and row error reporting); review & resolve student service requests with admin notes; issue student fee invoices, verify student-submitted payment references, and generate receipt numbers.
  - **Campus Life (`Calendar`, `Events`, `Mentors`)**: manage campus calendar milestones, create seat-limited campus events with live attendee rosters, maintain the mentor directory (`Faculty Mentor` badged), and monitor/reply to student mentorship inquiries.
  - **Export**: two-column layout combining Filter Scope controls with an Export Summary card (estimated row count, column chips, privacy note, Download CSV).
  - **Security Log**: `LoginActivity` audit telemetry with 24h failed attempts KPI, 14-day stacked green/rose bar SVG, `All` / `Failed` filter tabs, and rose-tinted failed event rows.

---

## Design Personalities, Tokens & Motion

All styling resides in `public/css/style.css` using `data-app` on `<body>` and `[data-theme="dark"]` on `<html>`:

- **Campus Fresh (`[data-app="public"]`, `[data-app="student"]`)**:
  - **Light Tokens**: canvas `#f6f4ee`, surface `#ffffff`, surface-2 `#fbf9f4`, border `#e8e3d8`, text `#0f1f1d`, muted `#5f6b68`, primary teal `#0f766e` (`#115e59` hover), coral `#fb7185`, sun `#f59e0b`, sky `#38bdf8`, lime `#84cc16`, violet `#8b5cf6`, radii `14px / 20px / 28px`, teal-tinted shadows.
  - **Dark Tokens**: canvas `#07110f`, surface `#0d1b19`, surface-2 `#122421`, border `#17302c`, text `#e7f3f0`, muted `#99b9b3`, primary accent `#2dd4bf`, gradient hero `#062927 -> #0b4a45 -> #0f766e`.
- **Command Center (`[data-app="admin"]`)**:
  - **Light Tokens**: canvas `#eef0f3`, surface `#ffffff`, surface-2 `#f6f7f9`, border `#dde1e7`, text `#111827`, muted `#6b7280`, solid ink buttons `#111827` (`#f59e0b` amber hover), sharp `6px / 8px` radii, 1px borders, permanent `#101216` charcoal sidebar with amber active highlight.
  - **Dark Tokens**: canvas `#0b0d10`, surface `#12151a`, surface-2 `#181c23`, border `#1f242c`, text `#e5e7eb`, muted `#9ca3af`, primary ink-inverse `#e5e7eb` (`#111827` foreground).
- **Self-Hosted Typography & Icons**: `Plus Jakarta Sans` (Campus Fresh display headings), `Inter` (UI body copy), and `JetBrains Mono` (Command Center KPIs, registration numbers, IPs, timestamps) loaded locally from `/assets/fonts/*.woff2` (`font-src 'self'`); UI icons served from `public/assets/icons.svg`.
- **Resilient Avatars**: `CampusUI.renderAvatar` renders a name-hashed gradient initials fallback while photos load or on `error`/`naturalWidth === 0`, frames images with a white 3px `.avatar-ring` + 1px `.avatar::after` inner border (keeping dark portraits legible), and places a light studio `#f6f4ee -> #ccfbf1` backdrop behind transparent PNG cutouts so no avatar ever turns into an unexplained black disc.
- **Ghost-Free Motion, Bubble Theme Toggle & Reduced Motion**: `CampusUI.swapView()` performs gapless swaps between Student Home and sub-views and skips outer-shell re-animation when switching sub-views within `#viewSubShell`, preventing white-screen flicker during navigation. Toggling light/dark mode triggers a center-origin circular bubble clip-path wipe (`document.startViewTransition` via `html.theme-bubble-vt` with a fixed `.theme-bubble-overlay` fallback). Header/sidebar nav groups use a shared CSS-variable gliding highlight (`--glide-x`/`--glide-w`, `--glide-y`/`--glide-h`) with vertical slot-roll labels on the landing nav and center-growing active 3px bars; primary/secondary CTA buttons use a left-to-right `scaleX(0→1)` fill-sweep. Under `@media (prefers-reduced-motion: reduce)`, transitions collapse globally (switching theme/views immediately) and the **Home page "Our team" marquee shows a static wrapped row (deliberate reduced-motion exception)** instead of continuously scrolling.
- **Our Team Marquee Data (`public/data/partners.json` & `public/js/marquee.js`)**: Lists `{ "name", "image" }` objects rendered as 48px squircle tiles (`--avatar-radius: 28%`) + names (`600` weight, non-interactive `pointer-events: none`, missing images fall back to initials tiles). Ships sample `"Team member 1..3"` entries; drop real photos into `public/assets/partners/` and edit `public/data/partners.json`. The moving track carries `aria-hidden="true"` while an `.sr-only` list exposes names to screen readers, keeping `animation-play-state: running !important` across hover/focus/active states at `data-speed="60"` px/s.
- **Rounded-Rectangle Controls & Squircle Avatars**: Interactive buttons use `40×40` rounded rectangles (`12px` radius, tinted hover, visible focus ring) including rounded-chip user menus (`avatar + name + chevron`); zero circular (`50%`) `<button>` elements. Avatars share `--avatar-radius: 28%` with a light studio backdrop and crisp border framing.
- **CSP Hygiene**: Zero inline `<script>`, zero inline `style="..."` HTML attributes, zero inline `on*=` handlers, and zero `innerHTML` usage with untrusted input.

### Command Center Keyboard Shortcuts

| Key / Chord | Action |
|---|---|
| `/` | Focus current search field (switches from Overview to Students search cleanly without typing `/`) |
| `g` then `o` / `s` / `u` / `f` / `r` / `v` / `b` / `k` / `e` / `m` / `a` / `h` / `c` / `x` / `l` / `p` | Jump to Overview, Students, Users, Faculty, Results, Services, Fee, Calendar, Events, Mentors, Announcements, Partner Showcase, Campus Showcase, Export, Security Log, or Profile |
| `?` | Open Keyboard Shortcuts modal |
| `Ctrl+K` / `Cmd+K` | Open global Command Palette (with live student search) |
| `Esc` | Close active modal, drawer, menu, palette, or mobile sidebar |

---

## API Documentation

Standard responses:
- Success: `{ "success": true, "message": "...", "data": ... }`
- Error: `{ "success": false, "message": "...", "errors": { ... } }` (`errors` included on validation/duplicate failures)
- Paginated Lists: `data: { items, page, limit, total }`

Status codes used: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `413`, `415`, `500`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Student self-registration (`student` role only) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Login; records `LoginActivity`, returns JWT + `redirectTo` |
| `GET` | `/api/auth/me` | Any logged-in user | Current user info (`hasPhoto`, `coverImageId` + `student` profile when role is `student`) |
| `POST / GET` | `/api/auth/profile/photo` | Any logged-in user | Upload (`multipart/form-data`, field `photo`, <= 2 MB) or fetch own portrait from MongoDB (`User.photoData`) |
| `PUT` | `/api/auth/profile/cover` | Any logged-in user | Update own active `CampusImage` profile cover (`{ coverImageId }`) or reset to `null` (Faculty & Admin cover picker; Students also support `/api/students/profile/cover`) |
| `GET` | `/api/auth/users/:id/photo` | Authenticated (RBAC-scoped) | Serves Faculty/Admin portraits (and Mentor directory cards) to any logged-in user; blocks cross-student portrait reads (`403`) |
| `PUT` | `/api/auth/change-password` | Any logged-in user | Verify current password, enforce complexity & non-reuse, update via `user.save()` |
| `GET` | `/api/auth/activity` | Any logged-in user | Last 10 `LoginActivity` records (`loginTime`, `status`, `ipAddress`) for caller only |
| `POST` | `/api/auth/logout` | Any logged-in user | Stateless logout acknowledgement |
| `GET` | `/api/students/profile` | Student | View own complete student profile |
| `PUT` | `/api/students/profile` | Student | Update `name`, `phone`, `address` only |
| `PUT` | `/api/students/profile/cover` | Student | Choose active `CampusImage` cover (`{ coverImageId }`) or reset to `null` |
| `POST` | `/api/students/profile/photo` | Student | Upload/replace profile photo (`multipart/form-data`, field `photo`) |
| `GET` | `/api/students` | Admin, Faculty | Search, filter (`department`, `year`, `isActive`), sort, paginate (`page`, `limit` <= 100) |
| `GET` | `/api/students/:id` | Admin, Faculty | View single student (Faculty omits `address`) |
| `PUT` | `/api/students/:id` | Admin | Update `name`, `registrationNo`, `department`, `year`, `phone`, `address` |
| `DELETE` | `/api/students/:id` | Admin | Transactionally delete `Student` + `User`, then delete photo |
| `GET` | `/api/students/:id/photo` | Admin, Faculty, Owner Student | Streams protected photo via `res.sendFile` |
| `GET` | `/api/announcements` | Any logged-in user | Role-filtered announcements (`all`+role audience), pinned first, newest first, paginated |
| `POST` | `/api/announcements` | Admin, Faculty | Create announcement (faculty restricted to `all` or `students`) |
| `PUT` | `/api/announcements/:id` | Admin (any), Faculty (own) | Edit announcement title, body, audience, or pinned status |
| `DELETE` | `/api/announcements/:id` | Admin (any), Faculty (own) | Delete announcement |
| `GET` | `/api/admin/stats` | Admin | Totals, department distribution, 14-day `registrationsByDay`, `previousPeriod` deltas, recent 5 students, and `operationsSummary` counters |
| `GET` | `/api/admin/activity` | Admin | Paginated `LoginActivity` audit list (`status`, `days`, `page`, `limit`), `failedLast24h`, and 14-day stacked `dailySeries` |
| `GET` | `/api/admin/users` | Admin | List users filtered by `role`, `isActive`, `search` (paginated) |
| `GET` | `/api/admin/users/:id/activity` | Admin | Last 10 `LoginActivity` records for a specific user |
| `POST` | `/api/admin/faculty` | Admin | Create a `faculty` User account and auto-sync an active `Mentor` card (accepts optional Mentor metadata) |
| `PUT` | `/api/admin/users/:id/role` | Admin | Switch non-admin user role between `faculty` and `student` (syncs linked `Mentor` status) |
| `PATCH` | `/api/admin/users/:id/status` | Admin | Activate or deactivate non-admin user (`{ "isActive": boolean }`) and sync linked `Mentor` active state |
| `GET` | `/api/showcase` | Any logged-in user | List active campus cover images sorted by `sortOrder` (`?all=true` admin includes inactive + `usedBy` counts) |
| `GET` | `/api/showcase/:id/image` | Any logged-in user | Stream campus photo (`sendFile`) with path-traversal guard, `Cache-Control: private, max-age=3600` & `ETag` (non-admin: active only) |
| `POST` | `/api/showcase` | Admin | Multi-file upload (`images` field, up to 10×5 MB JPEG/PNG/WebP, magic-byte verified, 12 total cap) |
| `PATCH` | `/api/showcase/:id` | Admin | Edit campus image `title` (2–80 chars), `isActive`, or `sortOrder` |
| `DELETE` | `/api/showcase/:id` | Admin | Delete `CampusImage`, clear matching `Student.coverImage` references to `null`, remove file |
| `GET` | `/api/showcase/partners` | Any logged-in user | Read partner marquee ticker config displayed below Digital ID Card |
| `GET` | `/api/admin/showcase` | Admin | Read partner marquee config (Admin view) |
| `PUT` | `/api/admin/showcase` | Admin | Update partner marquee visibility, heading, scroll speed, and badges |
| `GET` | `/api/admin/students/export` | Admin | Stream filtered student records as CSV |
| `GET` | `/api/campus/results` | Logged-in (scoped) | Student fetches own semester results + CGPA summary; Admin/Faculty can filter by student/semester |
| `POST / PUT / DELETE` | `/api/campus/results(/:id)` | Admin | Publish, update, or remove semester result records |
| `POST` | `/api/campus/results/import` | Admin | Bulk import/upsert results from `.csv` (`file` multipart or `{ csv }`), auto-routed by `registrationNo` or `email` |
| `GET / POST / PATCH / DELETE` | `/api/campus/services(/:id)` | Student / Admin | Student submits or cancels pending service requests; Admin updates status + notes |
| `GET / POST / PUT / DELETE` | `/api/campus/calendar(/:id)` | All / Admin | Read monthly/categorized campus calendar dates; Admin manages entries |
| `GET / POST / PUT / DELETE` | `/api/campus/events(/:id)` | All / Admin | Browse upcoming campus events; Admin manages events & views attendee rosters |
| `POST / DELETE` | `/api/campus/events/:id/register` | Student | Atomic seat-checked registration or cancellation for a campus event |
| `GET / POST / PUT / DELETE` | `/api/campus/mentors(/:id)` | All / Admin | Read active mentor directory (auto-syncs active Faculty accounts; `?all=true` admin); Admin creates, edits, or removes mentors |
| `GET / PUT` | `/api/campus/mentors/me` | Faculty | Read or update the signed-in faculty mentor's card (`department`, `designation`, `officeRoom`, `officeHours`, `specialization`, availability) |
| `GET / POST / PATCH` | `/api/campus/mentor-inquiries(/:id)` | Student / Faculty / Admin | Student messages active mentors; Faculty replies/resolves inquiries addressed to themselves; Admin replies across all mentors |
| `GET` | `/api/campus/students/:studentId/summary` | Admin | Compact academic & financial snapshot (`cgpa`, `totalResults`, `feeBalanceDue`, `feeTotalPaid`, `pendingServices`, `registeredEvents`) for Admin drawer |
| `GET / POST / PUT / DELETE` | `/api/campus/fees(/:id)` | Student / Admin | Student views own fee ledger/receipts; Admin issues invoices, verifies payments & generates receipts |
| `POST` | `/api/campus/fees/:id/submit` | Student | Submit payment mode & transaction/UTR reference (`submitted` pending admin verification) |

---

## Database & Collection Structure

Database name: `campusconnect`

1. **`users` (`models/User.js`)**:
   - `name` (String, 2–100), `email` (String, unique lowercase, <=254), `password` (bcrypt hash, `select: false`), `role` (`admin` | `faculty` | `student`), `isActive` (Boolean, default `true`), `createdAt`.
2. **`students` (`models/Student.js`) & `studentphotos` (`models/StudentPhoto.js`)**:
   - `Student`: `user` (ObjectId ref `User`, required, unique — enforces 1-to-1 Student ↔ User), `registrationNo` (String, unique uppercase, 3–30 `[A-Za-z0-9/-]`), `department` (2–100), `year` (Integer 1–6), `phone` (`^\+?\d{7,15}$`), `address` (<=300), `hasPhoto` (Boolean, default `false`), `coverImage` (ObjectId ref `CampusImage`, default `null`), `createdAt`.
   - `StudentPhoto`: `student` (ObjectId ref `Student`, required, unique), `data` (Buffer), `contentType` (`image/jpeg` | `image/png` | `image/webp`), `size` (Number), `updatedAt` (Date).
3. **`campusimages` (`models/CampusImage.js`) & `showcaseconfigs` (`models/ShowcaseConfig.js`)**:
   - `CampusImage`: `title` (2–80, default `"Campus photo"`), `filePath` (relative filename inside `SHOWCASE_UPLOAD_DIR`), `mimeType` (`image/jpeg` | `image/png` | `image/webp`), `size` (<= 5 MB), `isActive` (default `true`), `sortOrder` (Number), `uploadedBy` (ObjectId ref `User`), `createdAt`.
   - `ShowcaseConfig`: `key`, `enabled`, `heading`, `subheading`, `speedSec`, `items` array for the Student Digital ID partner marquee.
4. **`loginactivities` (`models/LoginActivity.js`)**:
   - `user` (optional ObjectId ref `User`), `email` (attempted email), `loginTime`, `status` (`success` | `failed`), `ipAddress`.
5. **`announcements` (`models/Announcement.js`)**:
   - `title` (3–120), `body` (1–2000), `audience` (`all` | `students` | `faculty`), `pinned` (Boolean), `author` (ObjectId ref `User`), `createdAt`.
6. **Campus Suite Collections (`Result`, `ServiceRequest`, `CalendarItem`, `CampusEvent`, `Mentor`, `MentorInquiry`, `FeeRecord`)**:
   - Store student semester marks/GPAs, service desk tickets, academic calendar milestones, capacity-capped events & registrations, faculty advisor profiles + inquiries, and fee invoices/receipts cleanly indexed per student/date/status (`cascade-cleaned` atomically whenever a student account is deleted).

---

## Authentication & Authorization Workflow

1. **Registration**: Request body is strictly type-checked (`role`/`isActive` rejected with `400`). Duplicate `email` or `registrationNo` returns `409`. `User` and `Student` are created atomically inside `session.withTransaction` (with a compensating delete fallback if the MongoDB server does not support transactions).
2. **Login**: Looks up `User` by lowercase email with `.select('+password')`. Uses `bcrypt.compare` against a valid dummy hash if the user does not exist so response timing does not leak registered emails. Returns generic `401 Invalid email or password` for unknown email or wrong password. Only *after* password verification does it check `isActive` (`403 Account is deactivated`). Logs every attempt in `LoginActivity`.
3. **JWT Signing & Verification**: `utils/generateToken.js` signs `{ id, role }` using pinned `HS256`. `authMiddleware` verifies the Bearer token with pinned `HS256`, loads the current `User` from MongoDB on every request, rejects inactive accounts with `403`, and never trusts the role claim inside the token—role/status changes made by an admin take effect immediately.
4. **RBAC**: `roleMiddleware.js` (`allowRoles(...)`) checks `req.user.role` loaded from MongoDB and returns `403` when unauthorized.

---

## CRUD Examples

### Register Student
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Aarav Patel","email":"aarav@college.edu","registrationNo":"CS2026-001","department":"Computer Science","year":2,"phone":"+919876543210","password":"Password1","confirmPassword":"Password1"}'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aarav@college.edu","password":"Password1"}'
```

### Search, Filter, Sort, and Paginate Students
```bash
curl "http://localhost:5000/api/students?search=CS2026&department=Computer&year=2&sort=name&page=1&limit=10" \
  -H "Authorization: Bearer <TOKEN>"
```

### Admin Update Student
```bash
curl -X PUT http://localhost:5000/api/students/<STUDENT_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -d '{"name":"Aarav Patel","registrationNo":"CS2026-001","department":"Data Science","year":3,"phone":"+919876543210","address":"Block A"}'
```

### Admin Delete Student
```bash
curl -X DELETE http://localhost:5000/api/students/<STUDENT_ID> \
  -H "Authorization: Bearer <ADMIN_TOKEN>"
```

---

## Photo & Campus Showcase Upload Workflows

### Profile Photo Workflow (MongoDB)

1. `uploadMiddleware.js` configures Multer 2.x `memoryStorage()` with a `2 MB` size limit (`LIMIT_FILE_SIZE` -> `413`), allowing only `image/jpeg`, `image/png`, and `image/webp` (`415` for SVG or other types).
2. `fileController.js` inspects the first 12 bytes of `req.file.buffer` for genuine JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`), or WebP (`RIFF....WEBP`) magic bytes matching the MIME type. On mismatch, it immediately rejects the upload with `415`.
3. Validated photos are upserted into the `StudentPhoto` MongoDB collection and `Student.hasPhoto` is set to `true` inside a MongoDB transaction (`runWithTransactionFallback`). Keeping binary image buffers in `StudentPhoto` keeps `Student` queries and CSV exports lightweight.
4. `GET /api/students/:id/photo` enforces role/ownership permissions, reads the photo buffer from `StudentPhoto`, sets `Cache-Control: private, no-cache` and an `ETag`, and returns the image (`404` when absent, falling back to initials / `/assets/default-profile.svg` in the UI).
5. Deleting a student deletes `StudentPhoto`, `Student`, and `User` inside the same transaction so orphaned photos never remain in MongoDB.

### Campus Showcase Upload Workflow (Admin Gallery -> Student Cover)

1. **Admin Upload (`POST /api/showcase`)**: `uploadShowcaseMiddleware` in `uploadMiddleware.js` stores up to 10 `images` (`5 MB` each, JPEG/PNG/WebP) in `SHOWCASE_UPLOAD_DIR` (`uploads/showcase`) using `crypto.randomUUID()` filenames; it is never statically exposed.
2. **Server Guards**: `showcaseController.js` enforces a hard maximum of `12` stored `CampusImage` records (existing + incoming) and verifies image magic bytes on every uploaded file—deleting all files in the batch if any file fails (`415`) or exceeds the cap (`400`).
3. **Management & Deletion**: Admin edits titles, `isActive`, and `sortOrder` via `PATCH /api/showcase/:id`. Deleting (`DELETE /api/showcase/:id`) deletes the document, clears matching `Student.coverImage` references back to `null`, and unlinks the file cleanly (`ENOENT` ignored).
4. **Student, Faculty & Admin Cover Picker (`PUT /api/students/profile/cover` & `PUT /api/auth/profile/cover`)**: Students, Faculty, and Admins all have a cover-banner header + pencil picker modal (and portrait upload via `User.photoData` in MongoDB for Faculty/Admin) browsing active showcase thumbnails via blob fetches (`GET /api/showcase/:id/image` with `Cache-Control: private, max-age=3600` & `ETag`) or choosing the built-in Campus Skyline SVG (`coverImageId: null`). Inactive or missing covers resolve automatically to `coverImageId: null`.

---

## Streams and CSV Export

`GET /api/admin/students/export` streams filtered student rows directly from MongoDB to the HTTP client without buffering the entire dataset in memory:

- **Readable Stream (`createCursorReadable`)**: Wraps the Mongoose aggregation cursor (`cursor.next()` / `cursor.close()`) in a Node.js `Readable` stream in object mode.
- **Transform Stream (`createCsvTransformStream`)**: Emits the CSV header (`name,email,registrationNo,department,year,phone,isActive,createdAt`) and converts each student record into an escaped CSV row, neutralizing formula injection by prefixing cells starting with `=`, `+`, `-`, or `@` with a single quote (`'`).
- **Writable Stream (`res`)**: Connected via `readableStream.pipe(csvTransform).pipe(res)`, which handles backpressure automatically between MongoDB reads and network writes. Error handlers are attached to every stream; if an error occurs after headers are sent, `res.destroy(err)` closes the response cleanly, and if the client disconnects early (`res` `close` before `writableFinished`), the database cursor is closed immediately.
- **Why `stream.pipeline` is more robust**: In Node.js, `.pipe()` does not automatically propagate errors backward or forward or destroy upstream/downstream streams when one stream errors or closes prematurely, requiring manual `'error'` listeners and cleanup on every stage (as implemented here). `stream.pipeline(readable, transform, res, callback)` (or `stream/promises.pipeline`) automatically destroys all participating streams on error or premature close and invokes a single completion callback.

---

## Where `async/await` Is Used

- **Database Connection (`config/db.js`)**: `await mongoose.connect(...)` ensures the HTTP server starts only after MongoDB connects.
- **Registration & Transactions (`controllers/authController.js`)**: `await session.withTransaction(...)`, duplicate checks, and `User.create` / `Student.create`.
- **Login & Audit Logging (`controllers/authController.js`)**: `await User.findOne(...).select('+password')`, `await user.comparePassword(...)`, and `await LoginActivity.create(...)`.
- **Password Hashing (`models/User.js`)**: Asynchronous `bcrypt.genSalt` and `bcrypt.hash` inside `userSchema.pre('save')`, plus `bcrypt.compare` in `comparePassword`.
- **CRUD & Aggregations (`controllers/studentController.js`, `controllers/adminController.js`)**: `await Student.aggregate(...)`, `await Student.findById(...)`, `await User.find(...)`, and transactional updates/deletes.
- **Photo Validation & Persistence (`controllers/fileController.js`)**: In-memory magic-byte validation on `req.file.buffer` and transactional `StudentPhoto` + `Student` updates.
- **Streaming Cursor Reads (`utils/csvStream.js`)**: `await cursor.next()` inside the `Readable` stream reader and `await cursor.close()` on teardown.
- **Admin Seeding (`scripts/seedAdmin.js`)**: `await connectDB()`, `await User.findOne(...)`, `await User.create(...)`, and `await mongoose.connection.close()`.

---

## Postman Instructions

1. Ensure the server is running and you have seeded the admin (`npm run seed:admin`).
2. Generate an expired token using your `.env` `JWT_SECRET`:
   ```bash
   node scripts/makeExpiredToken.js
   ```
   Copy the output string into the Postman collection variable `expiredToken`.
3. Import `postman/SIMS.postman_collection.json` into Postman.
4. Set the collection variables:
   - `baseUrl`: `http://localhost:5000`
   - `adminEmail`: your `ADMIN_EMAIL` from `.env`
   - `adminPassword`: your `ADMIN_PASSWORD` from `.env`
   - `expiredToken`: token printed by `makeExpiredToken.js`
   (Leave `adminToken`, `facultyToken`, `studentToken`, `studentId`, and `otherStudentId` empty—the collection test scripts populate them automatically when executed in order.)
5. **Supplying local test files for cases 21–25** (Postman file paths are not portable across machines):
   - **Case 21 (Valid photo)**: Select any local `.jpg`, `.png`, or `.webp` image under 2 MB in the `photo` form-data field.
   - **Case 22 (Unsupported type)**: Select any `.svg`, `.txt`, or `.pdf` file (for example, `public/assets/default-profile.svg`).
   - **Case 23 (Over 2 MB)**: Create a quick >2 MB dummy file locally and select it (you can test >2 MB Multer size rejection with a >2 MB file, e.g., generated via PowerShell/Node):
     ```powershell
     # PowerShell: create a temporary 2.1 MB test file outside uploads/
     $bytes = New-Object byte[] (2200000); [IO.File]::WriteAllBytes("oversize-test.png", $bytes)
     ```
   - **Case 24 (Replace photo)**: Select a second valid `.jpg`/`.png`/`.webp` image under 2 MB, then verify `GET /api/students/:id/photo` returns the new photo and only 1 `StudentPhoto` document exists for the student in MongoDB.
6. Folders **7–10** (Cases **28–49**) verify password changes (`PUT /api/auth/change-password`), caller-isolated login activity (`GET /api/auth/activity`), role-scoped announcements CRUD (`POST/GET/PUT/DELETE /api/announcements`), extended admin statistics (`GET /api/admin/stats` including `registrationsByDay` and `previousPeriod`), per-user activity auditing (`GET /api/admin/users/:id/activity`), and admin security log telemetry (`GET /api/admin/activity` RBAC `403`, invalid `status` `400`, `dailySeries`, `failedLast24h`, `?status=failed` filtering, and zero leaked passwords/tokens).
7. Run via Collection Runner or `npx newman`:
   ```bash
   npx newman run postman/SIMS.postman_collection.json --env-var "adminEmail=admin@sims.edu" --env-var "adminPassword=YOUR_ADMIN_PASSWORD" --env-var "expiredToken=YOUR_EXPIRED_TOKEN"
   ```

---

## Common Errors and Solutions

- **Atlas IP Allowlist (`MongooseServerSelectionError` / connection timeout)**: Add your current public IP under MongoDB Atlas **Security -> Network Access**.
- **Bad Credentials (`Authentication failed` / `bad auth`)**: Verify database username/password in Atlas **Database Access** and URL-encode special characters (`@`, `#`, `:`, `/`) in `MONGO_URI`.
- **SRV / DNS Error (`querySrv ECONNREFUSED` or `ENOTFOUND`)**: Switch your system DNS to `8.8.8.8` / `1.1.1.1`, or copy the Atlas **standard non-SRV (`mongodb://...`)** connection string into `MONGO_URI`.
- **Port in Use (`EADDRINUSE`)**: Change `PORT` in `.env` (e.g. `5001`) or stop the process already using port `5000`.
- **429 Too Many Requests**: Increase `AUTH_RATE_LIMIT_MAX` in `.env` (for example `100` or `500`) during automated Postman/Newman runs.
- **Multer Errors (`413` / `415`)**: `413` means the file exceeds `2 MB`; `415` means the MIME type or file magic bytes are not genuine JPEG, PNG, or WebP (or the file is an SVG/renamed text file).

---

## Design Decisions

- **Explicit `dbName: 'campusconnect'` in `config/db.js`**: Ensures MongoDB Atlas connection strings without a trailing database path always connect to the `campusconnect` database instead of `test`.
- **Helmet CSP `upgradeInsecureRequests` disabled in non-production**: Helmet v8 enables `upgrade-insecure-requests` by default; disabling it when `NODE_ENV !== 'production'` keeps plain `http://localhost:5000` working cleanly across browsers while enforcing `script-src 'self'`, `style-src 'self'`, `script-src-attr 'none'`, and `img-src 'self' data: blob:`.
- **Transaction fallback (`runWithTransactionFallback`)**: Uses Mongoose `session.withTransaction` when supported by Atlas/replica sets, and falls back to compensating cleanup when running against standalone MongoDB servers.
- **Pagination `limit` clamping**: Requests specifying `limit > 100` are safely clamped to `100` (while non-numeric or `< 1` values return `400`).
- **Promoted student record visibility**: When an admin changes a `student` user's role to `faculty`, the `Student` document is preserved, while `GET /api/students`, `GET /api/students/:id`, and CSV export exclude it because the linked user no longer has `role === 'student'`.
- **Native `bcrypt@^6.0.0`**: Installed and verified natively on Node.js v26.15.0, avoiding legacy `node-pre-gyp` build dependencies while matching the primary specification.
- **`.pipe()` with per-stream error and close handlers**: Follows the explicit Readable -> Transform -> Response `.pipe()` stream requirement while guarding against cursor leaks and mid-stream failures.
- **Self-hosted assets & shared `public/js/ui.js`**: Bundles `PlusJakartaSans-Variable.woff2`, `Inter-Variable.woff2`, and `JetBrainsMono-Variable.woff2` (`font-src 'self'`) plus a single SVG sprite (`icons.svg`) locally so strict Helmet CSP stays intact with zero external CDNs or inline styling/scripts; `ui.js` centralizes `[data-theme="dark"]` switching, SVG icons, initials-fallback avatars with light studio backdrops and 1px inner edge framing, sequential `swapView()` hash routing, and the `Ctrl/Cmd+K` command palette.
- **Personality token cascade (`[data-app]` + `[data-theme="dark"] [data-app]`)**: Places `data-app="public" | "student" | "admin"` on `<body>` while `data-theme="dark"` lives on `<html>`, and scopes dark override blocks to `[data-theme="dark"] [data-app=...]` so both Campus Fresh and Command Center dark palettes apply reliably without light-token specificity overrides.
- **Sequential `swapView()` student routing**: Replaces overlapping View Transition + CSS entrance fades with a sequence-guarded sequential fade-out -> hide -> mount -> slide-in pipeline so rapid hash and browser Back transitions never stack two views on screen simultaneously.
- **Custom `<select>` chevron via `data:image/svg+xml` + `::picker-icon` reset**: Uses inline data-URI chevron styling allowed under `img-src 'self' data: blob:` alongside `appearance: none` and `select::picker-icon { display: none; }` so both standalone Chromium and embedded WebViews render a single consistent arrow.
- **Client-side storage keys (`public/js/config.js`)**: Centralizes `sims_token`, `sims_theme`, `sims_last_seen_announcements`, and `sims_admin_sidebar_collapsed` in `window.SIMS_STORAGE_KEYS` inside `try/catch` blocks so preferences and unread indicators work reliably across pages.
- **Vercel Deployment Support (`server.js` & `config/db.js`)**: Exports the Express `app` directly for Vercel Fluid Compute, enables `app.set('trust proxy', 1)` when `VERCEL=1` or `TRUST_PROXY=1`, caches `mongoose.connect` across warm invocations, serves `public/` via Vercel CDN, and persists uploaded photos in MongoDB (`StudentPhoto`) rather than ephemeral local disk.
- **HTTPS Required in Production**: Deploy behind a TLS-terminating platform (Vercel, Render, Railway, or reverse proxy) with `NODE_ENV=production` so credentials, JWTs, and profile photos are encrypted in transit.
