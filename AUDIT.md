# SIMS Full-Stack Audit & Verification Record (`AUDIT.md`)

Audit scope: Entire **SIMS – Student Information Management System** codebase in `CampusConnect/` compared against GitHub `anandashibiona-ux/sims` (`main` @ `3221904`).
Test isolation: All automated & browser checks ran only against an ephemeral **`campusconnect_verify`** MongoDB database on `http://localhost:5051`, dropped cleanly afterward. Live `campusconnect` DB was never modified.

> **Version Control Note:** `git` CLI is not installed locally and `CampusConnect/` has no `.git` folder; pre-audit state was backed up to `../CampusConnect-before-audit/` (which matched GitHub `3221904` bit-for-bit across all 101 tracked blobs). Local fixes have **not** been pushed to GitHub or deployed to Vercel yet.

---

## Step 1: Architecture Map (Pages -> JS -> API Routes -> Models)

| HTML Page | Client JS Modules | Primary API Endpoints Used | Mongoose Models |
| --- | --- | --- | --- |
| `public/index.html` | `config.js`, `api.js`, `ui.js`, `marquee.js` | Static `public/data/partners.json`, footer `GET /api/health` | — |
| `public/login.html` | `config.js`, `api.js`, `ui.js`, `login.js` | `POST /api/auth/login` | `User`, `LoginActivity` |
| `public/register.html` | `config.js`, `api.js`, `ui.js`, `register.js` | `POST /api/auth/register` | `User`, `Student` |
| `public/dashboard.html` (Student) | `config.js`, `api.js`, `ui.js`, `qr.js`, `dashboard.js` | `/api/auth/*`, `/api/students/profile{,/cover,/photo}`, `/api/announcements`, `/api/showcase/*`, `/api/campus/*` | All 14 models |
| `public/faculty.html` (Faculty) | `config.js`, `api.js`, `ui.js`, `qr.js`, `faculty.js` | `/api/auth/*`, `/api/students{,/:id,/:id/photo}`, `/api/announcements`, `/api/showcase/*`, `/api/campus/{mentors/me,mentor-inquiries}` | `User`, `Student`, `StudentPhoto`, `LoginActivity`, `Announcement`, `CampusImage`, `Mentor`, `MentorInquiry` |
| `public/admin.html` (Admin) | `config.js`, `api.js`, `ui.js`, `qr.js`, `admin.js` | `/api/auth/*`, `/api/students/*`, `/api/admin/*`, `/api/announcements/*`, `/api/showcase/*`, `/api/campus/*` | All 14 models |

---

## Step 4 -> Step 5: All Fixed & Verified Issues

| Issue Found | Affected Files | Fix Applied & Post-Fix Proof |
| --- | --- | --- |
| **CRITICAL:** `fetchCachedPhoto(...).then is not a function` froze Student/Faculty/Mentor rendering | `public/js/api.js`, `admin.js`, `faculty.js`, `dashboard.js`, all 6 `public/*.html` | Made `fetchCachedPhoto` `async`, added `photoCacheEpoch` invalidation, added caller fallbacks & initials avatar recovery, bumped asset cache-buster to `?v=20261226d`. Verified **0 errors** across all 4 portals. |
| **HIGH:** Duplicate faculty fields inside `#createStudentForm` broke Admin `+ New Student` | `public/admin.html` | Removed copy-pasted `#fac*` inputs from `#createStudentForm` while preserving `#facDept`, `#facDesig`, `#facRoom`, `#facHours` inside `#createFacultyForm`. Tested creating, editing, and bulk-deleting `Modal Test Student`, plus `#createFacultyForm` input uniqueness. |
| **HIGH:** Invalid Table DOM (`<div>` inside `<tbody>`) on Admin & Faculty profile login history | `public/js/ui.js` (`renderActivityRows`) | Updated `renderActivityRows` to render `<tr><td>` rows when `container.tagName === 'TBODY'`. Verified semantic `<tr>` rows and zero direct `<div>` children on both `#facProfileActivityBody` and `#admProfileActivityBody`. |
| **HIGH:** Faculty could create `'students'`-only notices that vanished from `GET /api/announcements` | `controllers/announcementController.js` | Updated faculty query to `{ $or: [{ audience: { $in: ['all', 'faculty'] } }, { author: req.user._id }] }` combined safely with search via `$and`. Verified Faculty create -> `All`/`Students` filter -> delete in browser. |
| **MEDIUM:** Rapid Dark Mode toggle threw unhandled ViewTransition `TimeoutError` | `public/js/ui.js` (`toggleTheme`) | Cancelled active ViewTransition with `skipTransition()`, caught `vt.ready` & `vt.finished`. Rapid 0ms/60ms double-toggles produced **0 console errors**. |
| **MEDIUM:** Hovering landing nav links needed fallback for synthetic mouse events | `public/js/ui.js` (`attachNavGlide`) | Added `mouseover` alongside `pointerover` on nav glide containers (`index.html` not re-opened specifically for hover after the `?v=20261226d` change). |
| **MEDIUM:** Portrait metadata desync + `listUsers` loading `photoData` Buffers | `controllers/fileController.js`, `adminController.js`, `authController.js`, `middleware/authMiddleware.js` | Synced `User.hasPhoto` + `photoUpdatedAt` on student portrait upload, exposed `photoUpdatedAt` in `authMiddleware`/`formatAuthUser`, excluded `photoData` in `listUsers`. |
| **MEDIUM:** Vercel 4.5 MB batch limit on multi-image Campus Showcase upload | `public/js/admin.js` (`csUploadBtn`) | Chunked queued files sequentially into <= 3.5 MB batches. Tested 2-image upload, rename, toggle, Move Up/Down, and delete. |
| **MEDIUM:** Campus pagination, inquiry status filter, event `maxSeats`, & `runValidators` gaps | `controllers/campusController.js` | Rejected invalid paging/status & `maxSeats < registrations.length` with `400` (verified `{ badPage: 400, badInqStatus: 400, lowerMaxSeats: 400 }`); added `runValidators: true`. |
| **LOW:** Stats cache staleness on student self-rename, CSV leading-whitespace/tab formula guard, silent dropdown catch | `controllers/studentController.js`, `utils/csvStream.js`, `public/js/admin.js` | Added `invalidateAdminStatsCache()`, hardened `/^\s*[=+\-@\t\r]/`, logged `console.warn` in `ensureStudentOptions`. |

---

## Step 5 Verification Summary (All Run After Final Edit)

- **Newman Full Suite (`run-newman.js`):** **127 / 127 requests**, **234 / 234 assertions passed** (`0` failures, `35.3s`, avg `210ms`).
- **Extra Endpoint Checks (`run-uncovered.js`):** **13 / 13 passed** (`PUT /api/auth/profile`, `PUT /api/students/profile`, `POST /api/admin/students`, bulk status/delete, calendar `PUT`/`DELETE`, student `403`, logout, `404`/`400` photo, validation checks).
- **ESLint Audit:** **0 errors** (`1` intentional `require-await` warning on `async function fetchCachedPhoto`).
- **Live Browser E2E Walkthroughs:**
  - Public/Login/Register (`2b79e726`) -> **0 console errors** (`mouseover` fallback added to `.home-nav-links` afterwards in `ui.js`)
  - Student Portal all 12 modules + portrait/cover/service/calendar/event/mentor/fee/password round-trip (`87a46581`) -> **0 console errors**
  - Faculty Portal Directory/Drawer/Lightbox/Mentorship/Announcements/My Profile (`7266a5e3` + fix re-check in `21d2963e`) -> **0 console errors** after fix
  - Admin Command Center Overview/Students/Users/Faculty/Results/Services/Fees/Calendar/Events/Mentors/Announcements/Showcase/Campus Showcase/Export/Security Log/My Profile/Command Palette/Shortcuts/Rapid Dark Mode/Mobile (`f8dbed72` + `21d2963e`) -> **0 console errors**

---

## Inventories

### Database Models (14)
| File | Model | Description | Used By | Status |
| --- | --- | --- | --- | --- |
| models/User.js | User | Core credentials (name, email, bcrypt hash), RBAC role, isActive, portrait buffer (`photoData`, `photoUpdatedAt`), and `coverImage` ref. Fields: `name`, `email`, `password`, `role`, `isActive`, `hasPhoto`, `photoData`, `photoContentType`, `photoUpdatedAt`, `coverImage`, `createdAt`. Indexes: `{email} unique; {"email":1} unique; {"role":1,"isActive":1,"createdAt":-1}; {"isActive":1,"createdAt":-1}` | Auth, Student, Admin, File, Showcase controllers | Works (Newman #01-#105f, browser E2E) |
| models/Student.js | Student | Academic student profile linked 1:1 to `User` (`registrationNo`, `department`, `year`, `phone`, `address`, `hasPhoto`). Fields: `user`, `registrationNo`, `department`, `year`, `phone`, `address`, `hasPhoto`, `createdAt`. Indexes: `{user} unique; {registrationNo} unique; {"user":1} unique; {"registrationNo":1} unique; {"department":1,"year":1,"createdAt":-1}; {"year":1,"createdAt":-1}; {"createdAt":-1}` | Student, Admin, Auth, File, Campus controllers | Works (Newman, browser E2E) |
| models/StudentPhoto.js | StudentPhoto | Binary portrait photo storage for students (`student` 1:1 ref, `data` Buffer <= 2 MB, `contentType`). Fields: `student`, `data`, `contentType`, `size`, `updatedAt`. Indexes: `{student} unique; {"student":1} unique` | File, Student, Admin, Campus controllers | Works (Newman #21-#25, browser upload) |
| models/LoginActivity.js | LoginActivity | Sign-in audit trail (`user`, `email`, `status`, `ipAddress`, `loginTime`). Fields: `user`, `email`, `loginTime`, `status`, `ipAddress`. Indexes: `{"email":1,"loginTime":-1}; {"user":1,"loginTime":-1}; {"status":1,"loginTime":-1}; {"loginTime":-1}` | Auth, Admin, Student, Campus controllers | Works (Newman #31, #48-#49, browser) |
| models/Announcement.js | Announcement | Role-scoped campus announcements (`all`/`students`/`faculty`, `pinned`, `author`). Fields: `title`, `body`, `audience`, `author`, `pinned`, `createdAt`. Indexes: `{"pinned":-1,"createdAt":-1}; {"audience":1,"pinned":-1,"createdAt":-1}` | Announcement, Admin controllers | Works (Newman #32-#41, browser Admin/Faculty/Student) |
| models/CampusImage.js | CampusImage | Campus Showcase gallery image metadata + binary Buffer fallback (`isActive`, `sortOrder`). Fields: `title`, `filePath`, `mimeType`, `size`, `data`, `isActive`, `sortOrder`, `uploadedBy`, `createdAt`. Indexes: `{"isActive":1,"sortOrder":1,"createdAt":1}; {"sortOrder":1,"createdAt":1}` | Showcase, Auth controllers | Works (Newman #55-#65c, browser Admin & cover picker) |
| models/ShowcaseConfig.js | ShowcaseConfig | Singleton Partner Showcase marquee configuration and items (`key: default`). Fields: `key`, `enabled`, `heading`, `subheading`, `speedSec`, `items`, `updatedBy`, `updatedAt`. Indexes: `{key} unique; {"key":1} unique` | Showcase controller | Works (Newman #50-#54, browser Admin & Student) |
| models/Result.js | Result | Academic course results per student with marks, credits, auto grade & pass/fail. Fields: `student`, `semester`, `examSession`, `courseCode`, `subject`, `credits`, `marks`, `maxMarks`, `grade`, `status`, `publishedBy`, `createdAt`. Indexes: `{"student":1,"semester":1,"createdAt":-1}; {"semester":1}` | Campus, Admin controllers | Works (Newman #66-#68, #95-#97, browser Admin CSV/manual & Student) |
| models/ServiceRequest.js | ServiceRequest | Student campus service desk tickets (`pending`/`in_progress`/`ready`/etc.). Fields: `student`, `category`, `subject`, `details`, `priority`, `status`, `adminNote`, `reviewedBy`, `createdAt`, `updatedAt`. Indexes: `{"student":1,"createdAt":-1}; {"status":1,"createdAt":-1}` | Campus, Admin controllers | Works (Newman #69-#71, browser Admin/Student) |
| models/CalendarItem.js | CalendarItem | Academic calendar entries (`date`, `endDate`, `category`, `location`). Fields: `title`, `date`, `endDate`, `category`, `location`, `description`, `createdBy`, `createdAt`. Indexes: `{"date":1,"category":1}` | Campus, Admin controllers | Works (Newman #72-#73, uncovered API, browser Admin/Student) |
| models/CampusEvent.js | CampusEvent | Campus events with seat capacity (`maxSeats`, `isOpen`) & embedded `registrations`. Fields: `title`, `category`, `eventDate`, `timeSlot`, `venue`, `organizer`, `description`, `maxSeats`, `isOpen`, `registrations`, `createdBy`, `createdAt`. Indexes: `{"eventDate":1,"isOpen":1}; {"registrations.student":1}` | Campus, Admin controllers | Works (Newman #74-#77, browser Admin/Student) |
| models/Mentor.js | Mentor | Faculty/external mentor directory synced from Faculty accounts. Fields: `user`, `name`, `email`, `department`, `designation`, `officeHours`, `officeRoom`, `specialization`, `isActive`, `createdBy`, `createdAt`. Indexes: `{"isActive":-1,"name":1}; {"isActive":1,"department":1,"createdAt":1}; {"user":1} unique` | Campus, Admin controllers | Works (Newman #78, #88-#90, browser all portals) |
| models/MentorInquiry.js | MentorInquiry | Student-to-mentor advisement inquiry & reply thread. Fields: `student`, `mentor`, `subject`, `message`, `status`, `reply`, `repliedAt`, `repliedBy`, `createdAt`. Indexes: `{"student":1,"createdAt":-1}; {"mentor":1,"createdAt":-1}; {"status":1,"createdAt":-1}` | Campus, Admin controllers | Works (Newman #79-#80, #91-#94, browser all portals) |
| models/FeeRecord.js | FeeRecord | Student fee invoices, student payment submission, and admin receipt verification. Fields: `student`, `term`, `category`, `title`, `amount`, `dueDate`, `status`, `paymentMode`, `paymentRef`, `receiptNo`, `paidAt`, `adminNote`, `createdBy`, `createdAt`. Indexes: `{"student":1,"dueDate":-1}; {"status":1,"dueDate":-1}` | Campus, Admin controllers | Works (Newman #81-#84, browser Admin/Student) |

### API Routes (78)
| File:Line | Route | Description | Auth | Used By | Status |
| --- | --- | --- | --- | --- | --- |
| server.js:72 | GET /api/health | Health probe returning live MongoDB readyState and uptime. | Public | index.html, test harnesses | Works |
| server.js:135 | GET /favicon.ico | Returns HTTP 204 for legacy `/favicon.ico` requests. | Public | Browser implicit request | Not tested directly |
| routes/authRoutes.js:43 | POST /api/auth/register | Handles `POST /api/auth/register` requests. | See `routes/authRoutes.js:43` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:44 | POST /api/auth/login | Handles `POST /api/auth/login` requests. | See `routes/authRoutes.js:44` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:45 | GET /api/auth/me | Handles `GET /api/auth/me` requests. | See `routes/authRoutes.js:45` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:46 | PUT /api/auth/profile | Handles `PUT /api/auth/profile` requests. | See `routes/authRoutes.js:46` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:47 | POST /api/auth/profile/photo | Handles `POST /api/auth/profile/photo` requests. | See `routes/authRoutes.js:47` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:48 | GET /api/auth/profile/photo | Handles `GET /api/auth/profile/photo` requests. | See `routes/authRoutes.js:48` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:49 | PUT /api/auth/profile/cover | Handles `PUT /api/auth/profile/cover` requests. | See `routes/authRoutes.js:49` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:50 | GET /api/auth/users/:id/photo | Handles `GET /api/auth/users/:id/photo` requests. | See `routes/authRoutes.js:50` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:51 | POST /api/auth/logout | Handles `POST /api/auth/logout` requests. | See `routes/authRoutes.js:51` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:52 | PUT /api/auth/change-password | Handles `PUT /api/auth/change-password` requests. | See `routes/authRoutes.js:52` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/authRoutes.js:53 | GET /api/auth/activity | Handles `GET /api/auth/activity` requests. | See `routes/authRoutes.js:53` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:29 | GET /api/students/profile | Handles `GET /api/students/profile` requests. | See `routes/studentRoutes.js:29` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:30 | PUT /api/students/profile | Handles `PUT /api/students/profile` requests. | See `routes/studentRoutes.js:30` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:31 | PUT /api/students/profile/cover | Handles `PUT /api/students/profile/cover` requests. | See `routes/studentRoutes.js:31` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:40 | GET /api/students | Handles `GET /api/students` requests. | See `routes/studentRoutes.js:40` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:41 | GET /api/students/:id/photo | Handles `GET /api/students/:id/photo` requests. | See `routes/studentRoutes.js:41` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:42 | GET /api/students/:id | Handles `GET /api/students/:id` requests. | See `routes/studentRoutes.js:42` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:43 | PUT /api/students/:id | Handles `PUT /api/students/:id` requests. | See `routes/studentRoutes.js:43` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/studentRoutes.js:44 | DELETE /api/students/:id | Handles `DELETE /api/students/:id` requests. | See `routes/studentRoutes.js:44` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:28 | GET /api/admin/stats | Handles `GET /api/admin/stats` requests. | See `routes/adminRoutes.js:28` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:29 | GET /api/admin/activity | Handles `GET /api/admin/activity` requests. | See `routes/adminRoutes.js:29` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:30 | GET /api/admin/users | Handles `GET /api/admin/users` requests. | See `routes/adminRoutes.js:30` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:31 | GET /api/admin/users/:id/activity | Handles `GET /api/admin/users/:id/activity` requests. | See `routes/adminRoutes.js:31` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:32 | POST /api/admin/faculty | Handles `POST /api/admin/faculty` requests. | See `routes/adminRoutes.js:32` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:33 | PUT /api/admin/users/:id/role | Handles `PUT /api/admin/users/:id/role` requests. | See `routes/adminRoutes.js:33` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:34 | PATCH /api/admin/users/:id/status | Handles `PATCH /api/admin/users/:id/status` requests. | See `routes/adminRoutes.js:34` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:35 | POST /api/admin/students | Handles `POST /api/admin/students` requests. | See `routes/adminRoutes.js:35` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:36 | PATCH /api/admin/students/bulk-status | Handles `PATCH /api/admin/students/bulk-status` requests. | See `routes/adminRoutes.js:36` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:37 | POST /api/admin/students/bulk-delete | Handles `POST /api/admin/students/bulk-delete` requests. | See `routes/adminRoutes.js:37` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:38 | GET /api/admin/students/export | Handles `GET /api/admin/students/export` requests. | See `routes/adminRoutes.js:38` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:39 | GET /api/admin/showcase | Handles `GET /api/admin/showcase` requests. | See `routes/adminRoutes.js:39` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/adminRoutes.js:40 | PUT /api/admin/showcase | Handles `PUT /api/admin/showcase` requests. | See `routes/adminRoutes.js:40` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/announcementRoutes.js:19 | GET /api/announcements | Handles `GET /api/announcements` requests. | See `routes/announcementRoutes.js:19` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/announcementRoutes.js:20 | POST /api/announcements | Handles `POST /api/announcements` requests. | See `routes/announcementRoutes.js:20` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/announcementRoutes.js:21 | PUT /api/announcements/:id | Handles `PUT /api/announcements/:id` requests. | See `routes/announcementRoutes.js:21` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/announcementRoutes.js:22 | DELETE /api/announcements/:id | Handles `DELETE /api/announcements/:id` requests. | See `routes/announcementRoutes.js:22` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:23 | GET /api/showcase/partners | Handles `GET /api/showcase/partners` requests. | See `routes/showcaseRoutes.js:23` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:25 | GET /api/showcase | Handles `GET /api/showcase` requests. | See `routes/showcaseRoutes.js:25` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:26 | POST /api/showcase | Handles `POST /api/showcase` requests. | See `routes/showcaseRoutes.js:26` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:27 | GET /api/showcase/:id/image | Handles `GET /api/showcase/:id/image` requests. | See `routes/showcaseRoutes.js:27` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:28 | PATCH /api/showcase/:id | Handles `PATCH /api/showcase/:id` requests. | See `routes/showcaseRoutes.js:28` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/showcaseRoutes.js:29 | DELETE /api/showcase/:id | Handles `DELETE /api/showcase/:id` requests. | See `routes/showcaseRoutes.js:29` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:51 | GET /api/campus/results | Handles `GET /api/campus/results` requests. | See `routes/campusRoutes.js:51` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:52 | POST /api/campus/results | Handles `POST /api/campus/results` requests. | See `routes/campusRoutes.js:52` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:53 | POST /api/campus/results/import | Handles `POST /api/campus/results/import` requests. | See `routes/campusRoutes.js:53` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:54 | PUT /api/campus/results/:id | Handles `PUT /api/campus/results/:id` requests. | See `routes/campusRoutes.js:54` | Frontend / Postman / scripts | Not tested directly (POST /import & Admin form verified) |
| routes/campusRoutes.js:55 | DELETE /api/campus/results/:id | Handles `DELETE /api/campus/results/:id` requests. | See `routes/campusRoutes.js:55` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:58 | GET /api/campus/services | Handles `GET /api/campus/services` requests. | See `routes/campusRoutes.js:58` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:59 | POST /api/campus/services | Handles `POST /api/campus/services` requests. | See `routes/campusRoutes.js:59` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:60 | PATCH /api/campus/services/:id | Handles `PATCH /api/campus/services/:id` requests. | See `routes/campusRoutes.js:60` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:61 | DELETE /api/campus/services/:id | Handles `DELETE /api/campus/services/:id` requests. | See `routes/campusRoutes.js:61` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:64 | GET /api/campus/calendar | Handles `GET /api/campus/calendar` requests. | See `routes/campusRoutes.js:64` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:65 | POST /api/campus/calendar | Handles `POST /api/campus/calendar` requests. | See `routes/campusRoutes.js:65` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:66 | PUT /api/campus/calendar/:id | Handles `PUT /api/campus/calendar/:id` requests. | See `routes/campusRoutes.js:66` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:67 | DELETE /api/campus/calendar/:id | Handles `DELETE /api/campus/calendar/:id` requests. | See `routes/campusRoutes.js:67` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:70 | GET /api/campus/events | Handles `GET /api/campus/events` requests. | See `routes/campusRoutes.js:70` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:71 | POST /api/campus/events | Handles `POST /api/campus/events` requests. | See `routes/campusRoutes.js:71` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:72 | PUT /api/campus/events/:id | Handles `PUT /api/campus/events/:id` requests. | See `routes/campusRoutes.js:72` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:73 | DELETE /api/campus/events/:id | Handles `DELETE /api/campus/events/:id` requests. | See `routes/campusRoutes.js:73` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:74 | POST /api/campus/events/:id/register | Handles `POST /api/campus/events/:id/register` requests. | See `routes/campusRoutes.js:74` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:75 | DELETE /api/campus/events/:id/register | Handles `DELETE /api/campus/events/:id/register` requests. | See `routes/campusRoutes.js:75` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:78 | GET /api/campus/mentors | Handles `GET /api/campus/mentors` requests. | See `routes/campusRoutes.js:78` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:79 | GET /api/campus/mentors/me | Handles `GET /api/campus/mentors/me` requests. | See `routes/campusRoutes.js:79` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:80 | PUT /api/campus/mentors/me | Handles `PUT /api/campus/mentors/me` requests. | See `routes/campusRoutes.js:80` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:81 | POST /api/campus/mentors | Handles `POST /api/campus/mentors` requests. | See `routes/campusRoutes.js:81` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:82 | PUT /api/campus/mentors/:id | Handles `PUT /api/campus/mentors/:id` requests. | See `routes/campusRoutes.js:82` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:83 | DELETE /api/campus/mentors/:id | Handles `DELETE /api/campus/mentors/:id` requests. | See `routes/campusRoutes.js:83` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:84 | GET /api/campus/mentor-inquiries | Handles `GET /api/campus/mentor-inquiries` requests. | See `routes/campusRoutes.js:84` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:85 | POST /api/campus/mentor-inquiries | Handles `POST /api/campus/mentor-inquiries` requests. | See `routes/campusRoutes.js:85` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:86 | PATCH /api/campus/mentor-inquiries/:id | Handles `PATCH /api/campus/mentor-inquiries/:id` requests. | See `routes/campusRoutes.js:86` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:89 | GET /api/campus/fees | Handles `GET /api/campus/fees` requests. | See `routes/campusRoutes.js:89` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:90 | POST /api/campus/fees | Handles `POST /api/campus/fees` requests. | See `routes/campusRoutes.js:90` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:91 | PUT /api/campus/fees/:id | Handles `PUT /api/campus/fees/:id` requests. | See `routes/campusRoutes.js:91` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:92 | DELETE /api/campus/fees/:id | Handles `DELETE /api/campus/fees/:id` requests. | See `routes/campusRoutes.js:92` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:93 | POST /api/campus/fees/:id/submit | Handles `POST /api/campus/fees/:id/submit` requests. | See `routes/campusRoutes.js:93` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |
| routes/campusRoutes.js:96 | GET /api/campus/students/:studentId/summary | Handles `GET /api/campus/students/:studentId/summary` requests. | See `routes/campusRoutes.js:96` | Frontend / Postman / scripts | Works (Newman / uncovered-api / browser E2E) |

### Backend Functions (161)
| File:Line | Name | Description | Where Used | Status |
| --- | --- | --- | --- | --- |
| server.js:86 | validateEnv | Backend function/helper `validateEnv`. | `server.js` / routes | Works (Newman / browser E2E) |
| server.js:113 | ensureDatabase | Backend function/helper `ensureDatabase`. | `server.js` / routes | Works (Newman / browser E2E) |
| server.js:142 | startServer | Backend function/helper `startServer`. | `server.js` / routes | Works (Newman / browser E2E) |
| config/db.js:12 | connectDB | Backend function/helper `connectDB`. | `config/db.js` / routes | Works (Newman / browser E2E) |
| models/User.js:77 | pre('save') | Hashes password with 10-round bcrypt before save. | `User` saves | Works (Newman #01, #30b) |
| models/User.js:100 | comparePassword | Compares candidate password with bcrypt hash. | `authController` | Works (Newman #06-#07) |
| middleware/authMiddleware.js:10 | createAuthError | Backend function/helper `createAuthError`. | `middleware/authMiddleware.js` / routes | Works (Newman / browser E2E) |
| middleware/authMiddleware.js:20 | authMiddleware | Async Express handler `authMiddleware`. | `routes/` | Works (Newman / browser E2E) |
| middleware/roleMiddleware.js:5 | allowRoles | Backend function/helper `allowRoles`. | `middleware/roleMiddleware.js` / routes | Works (Newman / browser E2E) |
| middleware/uploadMiddleware.js:25 | resolveShowcaseUploadDir | Backend function/helper `resolveShowcaseUploadDir`. | `middleware/uploadMiddleware.js` / routes | Works (Newman / browser E2E) |
| middleware/uploadMiddleware.js:47 | fileFilter | Backend function/helper `fileFilter`. | `middleware/uploadMiddleware.js` / routes | Works (Newman / browser E2E) |
| middleware/uploadMiddleware.js:65 | csvFileFilter | Backend function/helper `csvFileFilter`. | `middleware/uploadMiddleware.js` / routes | Works (Newman / browser E2E) |
| middleware/notFoundHandler.js:5 | notFoundHandler | Backend function/helper `notFoundHandler`. | `middleware/notFoundHandler.js` / routes | Works (Newman / browser E2E) |
| middleware/errorHandler.js:7 | errorHandler | Backend function/helper `errorHandler`. | `middleware/errorHandler.js` / routes | Works (Newman / browser E2E) |
| utils/asyncHandler.js:5 | asyncHandler | Backend function/helper `asyncHandler`. | `utils/asyncHandler.js` / routes | Works (Newman / browser E2E) |
| utils/generateToken.js:7 | generateToken | Backend function/helper `generateToken`. | `utils/generateToken.js` / routes | Works (Newman / browser E2E) |
| utils/csvStream.js:23 | formatCsvCell | Backend function/helper `formatCsvCell`. | `utils/csvStream.js` / routes | Works (Newman / browser E2E) |
| utils/csvStream.js:44 | recordToCsvRow | Backend function/helper `recordToCsvRow`. | `utils/csvStream.js` / routes | Works (Newman / browser E2E) |
| utils/csvStream.js:51 | createCursorReadable | Backend function/helper `createCursorReadable`. | `utils/csvStream.js` / routes | Works (Newman / browser E2E) |
| utils/csvStream.js:101 | createCsvTransformStream | Backend function/helper `createCsvTransformStream`. | `utils/csvStream.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:16 | isPlainObject | Backend function/helper `isPlainObject`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:23 | hasValidImageMagicBytes | Backend function/helper `hasValidImageMagicBytes`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:51 | escapeRegex | Backend function/helper `escapeRegex`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:55 | validateStringField | Backend function/helper `validateStringField`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:69 | validateName | Backend function/helper `validateName`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:73 | validateEmail | Backend function/helper `validateEmail`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:82 | validatePassword | Backend function/helper `validatePassword`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:93 | validateRegistrationNo | Backend function/helper `validateRegistrationNo`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:102 | validateDepartment | Backend function/helper `validateDepartment`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:114 | validateYear | Backend function/helper `validateYear`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:124 | validatePhone | Backend function/helper `validatePhone`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:133 | validateAddress | Backend function/helper `validateAddress`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:137 | parsePagination | Backend function/helper `parsePagination`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:163 | isTransactionUnsupportedError | Backend function/helper `isTransactionUnsupportedError`. | `utils/helpers.js` / routes | Not triggered on Atlas replica set |
| utils/helpers.js:176 | runWithTransactionFallback | Backend function/helper `runWithTransactionFallback`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:195 | validateStudentCreatePayload | Backend function/helper `validateStudentCreatePayload`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:264 | createStudentAccount | Backend function/helper `createStudentAccount`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:325 | getCachedAdminStats | Backend function/helper `getCachedAdminStats`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:332 | setCachedAdminStats | Backend function/helper `setCachedAdminStats`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| utils/helpers.js:339 | invalidateAdminStatsCache | Backend function/helper `invalidateAdminStatsCache`. | `utils/helpers.js` / routes | Works (Newman / browser E2E) |
| controllers/authController.js:30 | getRedirectPath | Backend function/helper `getRedirectPath`. | `controllers/authController.js` / routes | Works (Newman / browser E2E) |
| controllers/authController.js:36 | formatAuthUser | Backend function/helper `formatAuthUser`. | `controllers/authController.js` / routes | Works (Newman / browser E2E) |
| controllers/authController.js:54 | register | Async Express handler `register`. | `routes/` | Works (Newman / browser E2E) |
| controllers/authController.js:95 | login | Async Express handler `login`. | `routes/` | Works (Newman / browser E2E) |
| controllers/authController.js:162 | getMe | Async Express handler `getMe`. | `routes/` | Works (Newman / browser E2E) |
| controllers/authController.js:197 | logout | Backend function/helper `logout`. | `controllers/authController.js` / routes | Works (Newman / browser E2E) |
| controllers/authController.js:209 | changePassword | Async Express handler `changePassword`. | `routes/` | Works (Newman / browser E2E) |
| controllers/authController.js:280 | getMyActivity | Async Express handler `getMyActivity`. | `routes/` | Works (Newman / browser E2E) |
| controllers/authController.js:305 | updateMyProfile | Async Express handler `updateMyProfile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:55 | formatStudentResponse | Backend function/helper `formatStudentResponse`. | `controllers/studentController.js` / routes | Works (Newman / browser E2E) |
| controllers/studentController.js:80 | buildStudentQueryPipeline | Backend function/helper `buildStudentQueryPipeline`. | `controllers/studentController.js` / routes | Works (Newman / browser E2E) |
| controllers/studentController.js:219 | getOwnProfile | Async Express handler `getOwnProfile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:239 | updateOwnProfile | Async Express handler `updateOwnProfile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:306 | listStudents | Async Express handler `listStudents`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:327 | getStudentById | Async Express handler `getStudentById`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:352 | updateStudentById | Async Express handler `updateStudentById`. | `routes/` | Works (Newman / browser E2E) |
| controllers/studentController.js:445 | deleteStudentById | Async Express handler `deleteStudentById`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:42 | validateBulkStudentIds | Backend function/helper `validateBulkStudentIds`. | `controllers/adminController.js` / routes | Works (Newman / browser E2E) |
| controllers/adminController.js:76 | loadEditableNonAdminUser | Backend function/helper `loadEditableNonAdminUser`. | `controllers/adminController.js` / routes | Works (Newman / browser E2E) |
| controllers/adminController.js:101 | listUsers | Async Express handler `listUsers`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:183 | createFaculty | Async Express handler `createFaculty`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:273 | updateUserRole | Async Express handler `updateUserRole`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:343 | updateUserStatus | Async Express handler `updateUserStatus`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:393 | exportStudentsCsv | Backend function/helper `exportStudentsCsv`. | `controllers/adminController.js` / routes | Works (Newman / browser E2E) |
| controllers/adminController.js:441 | getAdminStats | Async Express handler `getAdminStats`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:658 | getUserActivityByAdmin | Async Express handler `getUserActivityByAdmin`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:695 | getAdminActivity | Async Express handler `getAdminActivity`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:808 | createStudentByAdmin | Async Express handler `createStudentByAdmin`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:830 | bulkUpdateStudentStatus | Async Express handler `bulkUpdateStudentStatus`. | `routes/` | Works (Newman / browser E2E) |
| controllers/adminController.js:872 | bulkDeleteStudents | Async Express handler `bulkDeleteStudents`. | `routes/` | Works (Newman / browser E2E) |
| controllers/announcementController.js:14 | formatAnnouncement | Backend function/helper `formatAnnouncement`. | `controllers/announcementController.js` / routes | Works (Newman / browser E2E) |
| controllers/announcementController.js:29 | validateAnnouncementPayload | Backend function/helper `validateAnnouncementPayload`. | `controllers/announcementController.js` / routes | Works (Newman / browser E2E) |
| controllers/announcementController.js:93 | listAnnouncements | Async Express handler `listAnnouncements`. | `routes/` | Works (Newman / browser E2E) |
| controllers/announcementController.js:155 | createAnnouncement | Async Express handler `createAnnouncement`. | `routes/` | Works (Newman / browser E2E) |
| controllers/announcementController.js:185 | updateAnnouncement | Async Express handler `updateAnnouncement`. | `routes/` | Works (Newman / browser E2E) |
| controllers/announcementController.js:231 | deleteAnnouncement | Async Express handler `deleteAnnouncement`. | `routes/` | Works (Newman / browser E2E) |
| controllers/fileController.js:13 | sendBinaryImage | Backend function/helper `sendBinaryImage`. | `controllers/fileController.js` / routes | Works (Newman / browser E2E) |
| controllers/fileController.js:34 | uploadProfilePhoto | Async Express handler `uploadProfilePhoto`. | `routes/` | Works (Newman / browser E2E) |
| controllers/fileController.js:95 | getStudentPhoto | Async Express handler `getStudentPhoto`. | `routes/` | Works (Newman / browser E2E) |
| controllers/fileController.js:143 | uploadMyPhoto | Async Express handler `uploadMyPhoto`. | `routes/` | Works (Newman / browser E2E) |
| controllers/fileController.js:200 | serveUserPhoto | Backend function/helper `serveUserPhoto`. | `controllers/fileController.js` / routes | Works (Newman / browser E2E) |
| controllers/fileController.js:249 | getMyPhoto | Async Express handler `getMyPhoto`. | `routes/` | Works (Newman / browser E2E) |
| controllers/fileController.js:250 | getUserPhoto | Async Express handler `getUserPhoto`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:15 | resolveActiveCoverId | Backend function/helper `resolveActiveCoverId`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:62 | formatCampusImage | Backend function/helper `formatCampusImage`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:78 | cleanupUploadedFiles | Backend function/helper `cleanupUploadedFiles`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:85 | sanitizeUploadTitle | Backend function/helper `sanitizeUploadTitle`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:96 | parseOptionalTitles | Backend function/helper `parseOptionalTitles`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:117 | resolveSafeShowcasePath | Backend function/helper `resolveSafeShowcasePath`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:133 | listCampusImages | Async Express handler `listCampusImages`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:165 | getCampusImageFile | Async Express handler `getCampusImageFile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:225 | uploadCampusImages | Async Express handler `uploadCampusImages`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:291 | updateCampusImage | Async Express handler `updateCampusImage`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:352 | deleteCampusImage | Async Express handler `deleteCampusImage`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:382 | formatPartnerShowcase | Backend function/helper `formatPartnerShowcase`. | `controllers/showcaseController.js` / routes | Works (Newman / browser E2E) |
| controllers/showcaseController.js:399 | getShowcase | Async Express handler `getShowcase`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:418 | updateShowcase | Async Express handler `updateShowcase`. | `routes/` | Works (Newman / browser E2E) |
| controllers/showcaseController.js:497 | updateCover | Async Express handler `updateCover`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:27 | resolveCampusQueryPaging | Backend function/helper `resolveCampusQueryPaging`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:59 | cleanupStudentCampusData | Backend function/helper `cleanupStudentCampusData`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:74 | resolveStudentForUser | Backend function/helper `resolveStudentForUser`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:86 | checkAllowedKeys | Backend function/helper `checkAllowedKeys`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:94 | parseNumberField | Backend function/helper `parseNumberField`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:102 | parseDateField | Backend function/helper `parseDateField`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:109 | computeGradeFromMarks | Backend function/helper `computeGradeFromMarks`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:121 | formatStudentRef | Backend function/helper `formatStudentRef`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:135 | generateReceiptNo | Backend function/helper `generateReceiptNo`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:143 | formatResult | Backend function/helper `formatResult`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:161 | summarizeResults | Backend function/helper `summarizeResults`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:189 | getResults | Async Express handler `getResults`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:226 | validateResultPayload | Backend function/helper `validateResultPayload`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:292 | createResult | Async Express handler `createResult`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:319 | updateResult | Async Express handler `updateResult`. | `routes/` | Not tested directly (upsert via CSV tested) |
| controllers/campusController.js:350 | deleteResult | Async Express handler `deleteResult`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:391 | parseCsvText | Backend function/helper `parseCsvText`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:429 | importResultsCsv | Async Express handler `importResultsCsv`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:635 | formatServiceRequest | Backend function/helper `formatServiceRequest`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:651 | getServices | Async Express handler `getServices`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:680 | createServiceRequest | Async Express handler `createServiceRequest`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:721 | updateServiceRequest | Async Express handler `updateServiceRequest`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:760 | deleteServiceRequest | Async Express handler `deleteServiceRequest`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:786 | formatCalendarItem | Backend function/helper `formatCalendarItem`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:799 | getCalendarItems | Async Express handler `getCalendarItems`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:828 | validateCalendarPayload | Backend function/helper `validateCalendarPayload`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:872 | createCalendarItem | Async Express handler `createCalendarItem`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:884 | updateCalendarItem | Async Express handler `updateCalendarItem`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:901 | deleteCalendarItem | Async Express handler `deleteCalendarItem`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:915 | formatEvent | Backend function/helper `formatEvent`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:948 | getEvents | Async Express handler `getEvents`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:975 | validateEventPayload | Backend function/helper `validateEventPayload`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1028 | createEvent | Async Express handler `createEvent`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1041 | updateEvent | Async Express handler `updateEvent`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1078 | deleteEvent | Async Express handler `deleteEvent`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1089 | registerForEvent | Async Express handler `registerForEvent`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1125 | cancelEventRegistration | Async Express handler `cancelEventRegistration`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1155 | formatMentor | Backend function/helper `formatMentor`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1177 | syncFacultyMentorForUser | Backend function/helper `syncFacultyMentorForUser`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1227 | formatInquiry | Backend function/helper `formatInquiry`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1246 | getMentors | Async Express handler `getMentors`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1265 | getMyMentorProfile | Async Express handler `getMyMentorProfile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1295 | updateMyMentorProfile | Async Express handler `updateMyMentorProfile`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1346 | validateMentorPayload | Backend function/helper `validateMentorPayload`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1395 | createMentor | Async Express handler `createMentor`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1408 | updateMentor | Async Express handler `updateMentor`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1426 | deleteMentor | Async Express handler `deleteMentor`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1438 | getMentorInquiries | Async Express handler `getMentorInquiries`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1478 | createMentorInquiry | Async Express handler `createMentorInquiry`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1514 | updateMentorInquiry | Async Express handler `updateMentorInquiry`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1571 | formatFee | Backend function/helper `formatFee`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1591 | summarizeFees | Backend function/helper `summarizeFees`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1613 | getFees | Async Express handler `getFees`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1648 | validateFeePayload | Backend function/helper `validateFeePayload`. | `controllers/campusController.js` / routes | Works (Newman / browser E2E) |
| controllers/campusController.js:1705 | createFee | Async Express handler `createFee`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1731 | updateFee | Async Express handler `updateFee`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1764 | deleteFee | Async Express handler `deleteFee`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1775 | submitFeePayment | Async Express handler `submitFeePayment`. | `routes/` | Works (Newman / browser E2E) |
| controllers/campusController.js:1815 | getStudentCampusSnapshot | Async Express handler `getStudentCampusSnapshot`. | `routes/` | Works (Newman / browser E2E) |
| scripts/seedAdmin.js:11 | seedAdmin | Backend function/helper `seedAdmin`. | `scripts/seedAdmin.js` / routes | Works (Newman / browser E2E) |
| scripts/makeExpiredToken.js:1 | (CLI script) | Generates expired HS256 JWT for Newman expiry test. | `scratch/run-newman.js` | Works (Newman #12) |
| scripts/backfillFacultyMentors.js:13 | backfillFacultyMentors | Backend function/helper `backfillFacultyMentors`. | `scripts/backfillFacultyMentors.js` / routes | Not tested (migration script left read-only) |
| scripts/migrateStudentCovers.js:12 | migrateStudentCovers | Backend function/helper `migrateStudentCovers`. | `scripts/migrateStudentCovers.js` / routes | Not tested (migration script left read-only) |

### Frontend Functions (260)
| File:Line | Name | Description | Where Used | Status |
| --- | --- | --- | --- | --- |
| public/js/config.js:1 | SIMS_CONFIG | Centralized storage keys and `API_BASE`. | All HTML + JS | Works (browser verified) |
| public/js/api.js:14 | getToken | Frontend function `getToken` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:18 | setToken | Frontend function `setToken` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:24 | clearToken | Frontend function `clearToken` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:28 | getRoleHome | Frontend function `getRoleHome` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:34 | apiRequest | Frontend function `apiRequest` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:90 | fetchProtectedBlob | Frontend function `fetchProtectedBlob` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:122 | fetchCachedPhoto | Frontend function `fetchCachedPhoto` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:160 | clearPhotoCache | Frontend function `clearPhotoCache` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:172 | downloadProtectedFile | Frontend function `downloadProtectedFile` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:211 | requireAuthAndRole | Frontend function `requireAuthAndRole` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:242 | performLogout | Frontend function `performLogout` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:256 | showToast | Frontend function `showToast` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:316 | clearFieldErrors | Frontend function `clearFieldErrors` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:326 | showFieldErrors | Frontend function `showFieldErrors` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:340 | setButtonLoading | Frontend function `setButtonLoading` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/api.js:368 | formatDate | Frontend function `formatDate` in `api.js`. | `api.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:8 | getSavedTheme | Frontend function `getSavedTheme` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:24 | applyTheme | Frontend function `applyTheme` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:58 | toggleTheme | Frontend function `toggleTheme` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:122 | createIcon | Frontend function `createIcon` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:132 | clearEl | Frontend function `clearEl` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:140 | dom | Frontend function `dom` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:178 | debounce | Frontend function `debounce` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:186 | getInitials | Frontend function `getInitials` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:196 | getGreetingName | Frontend function `getGreetingName` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:211 | pickReloadIndex | Frontend function `pickReloadIndex` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:222 | shuffleArray | Frontend function `shuffleArray` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:231 | shuffleTiles | Frontend function `shuffleTiles` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:256 | getAvatarColorClass | Frontend function `getAvatarColorClass` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:265 | renderAvatar | Frontend function `renderAvatar` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:315 | animateCountUp | Frontend function `animateCountUp` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:329 | step | Frontend function `step` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:340 | swapView | Frontend function `swapView` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:384 | applyStagger | Frontend function `applyStagger` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:391 | triggerShake | Frontend function `triggerShake` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:399 | observeOnce | Frontend function `observeOnce` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:417 | formatRelativeTime | Frontend function `formatRelativeTime` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:431 | copyToClipboard | Frontend function `copyToClipboard` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:442 | evaluatePasswordStrength | Frontend function `evaluatePasswordStrength` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:461 | wirePasswordToggle | Frontend function `wirePasswordToggle` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:475 | getFocusableElements | Frontend function `getFocusableElements` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:486 | createFocusTrap | Frontend function `createFocusTrap` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:490 | handleKeydown | Frontend function `handleKeydown` in `ui.js`. | `ui.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/ui.js:533 | getLastSeenAnnouncements | Frontend function `getLastSeenAnnouncements` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:542 | markAnnouncementsSeen | Frontend function `markAnnouncementsSeen` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:550 | countUnreadAnnouncements | Frontend function `countUnreadAnnouncements` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:558 | buildEmptyState | Frontend function `buildEmptyState` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:572 | wirePasswordMeter | Frontend function `wirePasswordMeter` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:599 | wireSegmented | Frontend function `wireSegmented` in `ui.js`. | `ui.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/ui.js:620 | bindRefreshButton | Frontend function `bindRefreshButton` in `ui.js`. | `ui.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/ui.js:642 | renderPaginationNums | Frontend function `renderPaginationNums` in `ui.js`. | `ui.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/ui.js:660 | renderBellPopoverList | Frontend function `renderBellPopoverList` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:689 | renderAnnouncementCard | Frontend function `renderAnnouncementCard` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:707 | renderActivityRows | Frontend function `renderActivityRows` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:746 | initHeaderMenus | Frontend function `initHeaderMenus` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:754 | closeAll | Frontend function `closeAll` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:807 | initCommandPalette | Frontend function `initCommandPalette` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:826 | closePalette | Frontend function `closePalette` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:831 | openPalette | Frontend function `openPalette` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:839 | renderListItems | Frontend function `renderListItems` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:879 | updateSelection | Frontend function `updateSelection` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:892 | renderResults | Frontend function `renderResults` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:976 | initLandingFeatures | Frontend function `initLandingFeatures` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1064 | attachNavGlide | Frontend function `attachNavGlide` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1157 | initNavMotion | Frontend function `initNavMotion` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1241 | getPartnerLogoUrl | Frontend function `getPartnerLogoUrl` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1248 | renderShowcaseMarquee | Frontend function `renderShowcaseMarquee` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1312 | createCampusSkylineSvg | Frontend function `createCampusSkylineSvg` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1370 | mountCoverSystem | Frontend function `mountCoverSystem` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1407 | applyCover | Frontend function `applyCover` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1451 | closeModal | Frontend function `closeModal` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1456 | updatePreview | Frontend function `updatePreview` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1478 | selectRadio | Frontend function `selectRadio` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1491 | renderOptions | Frontend function `renderOptions` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1544 | openModal | Frontend function `openModal` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/ui.js:1587 | wireUserPhotoUpload | Frontend function `wireUserPhotoUpload` in `ui.js`. | `ui.js` / portal UI | Works (browser E2E verified) |
| public/js/login.js:1 | (DOMContentLoaded IIFE) | Login submit handler, password toggle, forgot-password hint. | `public/login.html` | Works (browser Part 1) |
| public/js/register.js:28 | validateForm | Frontend function `validateForm` in `register.js`. | `register.js` / portal UI | Works (browser E2E verified) |
| public/js/marquee.js:2 | getInitialsBadgeText | Frontend function `getInitialsBadgeText` in `marquee.js`. | `marquee.js` / portal UI | Works (browser E2E verified) |
| public/js/marquee.js:15 | resolveImagePath | Frontend function `resolveImagePath` in `marquee.js`. | `marquee.js` / portal UI | Works (browser E2E verified) |
| public/js/marquee.js:23 | createPartnerNode | Frontend function `createPartnerNode` in `marquee.js`. | `marquee.js` / portal UI | Works (browser E2E verified) |
| public/js/marquee.js:67 | buildTrack | Frontend function `buildTrack` in `marquee.js`. | `marquee.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:13 | gfMul | Frontend function `gfMul` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:17 | rsGenerator | Frontend function `rsGenerator` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:31 | rsEncode | Frontend function `rsEncode` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:64 | totalDataCapacity | Frontend function `totalDataCapacity` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:68 | encodePayloadBytes | Frontend function `encodePayloadBytes` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:72 | selectVersion | Frontend function `selectVersion` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:81 | buildCodewords | Frontend function `buildCodewords` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:136 | createMatrix | Frontend function `createMatrix` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:206 | placeCodewords | Frontend function `placeCodewords` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:225 | maskBit | Frontend function `maskBit` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:239 | writeFormatBits | Frontend function `writeFormatBits` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:259 | penaltyScore | Frontend function `penaltyScore` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:293 | encodeMatrix | Frontend function `encodeMatrix` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/qr.js:323 | renderSvgElement | Frontend function `renderSvgElement` in `qr.js`. | `qr.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:107 | cloneSkylineSvg | Frontend function `cloneSkylineSvg` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:136 | applyStudentCover | Frontend function `applyStudentCover` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:324 | randomizeDashboardIconColors | Frontend function `randomizeDashboardIconColors` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:364 | revokeUrl | Frontend function `revokeUrl` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:377 | updateClock | Frontend function `updateClock` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:405 | getGreetingPrefix | Frontend function `getGreetingPrefix` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:412 | refreshAllAvatars | Frontend function `refreshAllAvatars` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:425 | loadProtectedPhoto | Frontend function `loadProtectedPhoto` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:444 | updateCompleteness | Frontend function `updateCompleteness` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:498 | hydrateProfileData | Frontend function `hydrateProfileData` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:594 | updateProfileTabUI | Frontend function `updateProfileTabUI` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:615 | renderAnnouncements | Frontend function `renderAnnouncements` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:643 | renderActivity | Frontend function `renderActivity` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:681 | parseHash | Frontend function `parseHash` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:690 | applyRoute | Frontend function `applyRoute` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:781 | ensureCampusModuleLoaded | Frontend function `ensureCampusModuleLoaded` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:797 | renderStudentResults | Frontend function `renderStudentResults` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:834 | loadStudentResults | Frontend function `loadStudentResults` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:875 | renderStudentServices | Frontend function `renderStudentServices` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:929 | loadStudentServices | Frontend function `loadStudentServices` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:987 | renderCalendarUI | Frontend function `renderCalendarUI` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1086 | loadStudentCalendar | Frontend function `loadStudentCalendar` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1122 | renderStudentEvents | Frontend function `renderStudentEvents` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1198 | loadStudentEvents | Frontend function `loadStudentEvents` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1224 | renderMentorSection | Frontend function `renderMentorSection` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1318 | loadStudentMentors | Frontend function `loadStudentMentors` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1397 | openFeeReceiptModal | Frontend function `openFeeReceiptModal` in `dashboard.js`. | `dashboard.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/dashboard.js:1417 | renderStudentFees | Frontend function `renderStudentFees` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1490 | loadStudentFees | Frontend function `loadStudentFees` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1546 | closeCoverModal | Frontend function `closeCoverModal` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1551 | updateCoverPreviewDisplay | Frontend function `updateCoverPreviewDisplay` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1573 | syncCoverRadioSelection | Frontend function `syncCoverRadioSelection` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1586 | renderCoverRadioOptions | Frontend function `renderCoverRadioOptions` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1653 | openCoverModal | Frontend function `openCoverModal` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1699 | navigateTo | Frontend function `navigateTo` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1835 | setUploadRing | Frontend function `setUploadRing` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/dashboard.js:1843 | optimizePortraitFile | Frontend function `optimizePortraitFile` in `dashboard.js`. | `dashboard.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/dashboard.js:1883 | handleSelectedFile | Frontend function `handleSelectedFile` in `dashboard.js`. | `dashboard.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:160 | updateViewModeUI | Frontend function `updateViewModeUI` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:170 | setViewMode | Frontend function `setViewMode` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:181 | syncQuickYearPills | Frontend function `syncQuickYearPills` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:187 | syncSortHeaders | Frontend function `syncSortHeaders` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:247 | renderAllFacultyAvatars | Frontend function `renderAllFacultyAvatars` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:256 | loadFacultyPortrait | Frontend function `loadFacultyPortrait` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:285 | hydrateFacultyIdentity | Frontend function `hydrateFacultyIdentity` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:341 | loadFacultyActivity | Frontend function `loadFacultyActivity` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:354 | switchTab | Frontend function `switchTab` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:459 | updateMentorCounters | Frontend function `updateMentorCounters` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:468 | renderFacultyInquiries | Frontend function `renderFacultyInquiries` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:537 | loadFacultyMentorship | Frontend function `loadFacultyMentorship` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:603 | closePhotoLightbox | Frontend function `closePhotoLightbox` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:624 | closeDrawer | Frontend function `closeDrawer` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:667 | closePwModal | Frontend function `closePwModal` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:704 | updateDrawerNavButtons | Frontend function `updateDrawerNavButtons` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:717 | stepDrawer | Frontend function `stepDrawer` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:728 | openStudentDrawer | Frontend function `openStudentDrawer` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:773 | applyDepartmentFilter | Frontend function `applyDepartmentFilter` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:780 | renderFilterChips | Frontend function `renderFilterChips` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:802 | resetAllFilters | Frontend function `resetAllFilters` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:810 | hydrateStudentAvatar | Frontend function `hydrateStudentAvatar` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:820 | makeDeptBadgeButton | Frontend function `makeDeptBadgeButton` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:829 | makeEmptyStudentsState | Frontend function `makeEmptyStudentsState` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:840 | renderStudentsTable | Frontend function `renderStudentsTable` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:881 | renderStudentsCards | Frontend function `renderStudentsCards` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:930 | renderStudentsView | Frontend function `renderStudentsView` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:935 | syncDepartmentDatalist | Frontend function `syncDepartmentDatalist` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:952 | loadStudents | Frontend function `loadStudents` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:1008 | renderBellList | Frontend function `renderBellList` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:1024 | renderAnnouncements | Frontend function `renderAnnouncements` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:1094 | loadAnnouncements | Frontend function `loadAnnouncements` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:1103 | updateAnnCharCounter | Frontend function `updateAnnCharCounter` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/faculty.js:1131 | resetAnnForm | Frontend function `resetAnnForm` in `faculty.js`. | `faculty.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:265 | svgEl | Frontend function `svgEl` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:271 | drawChartAxes | Frontend function `drawChartAxes` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:287 | syncFailedAlerts | Frontend function `syncFailedAlerts` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:303 | bindModal | Frontend function `bindModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:327 | closeAllKebabs | Frontend function `closeAllKebabs` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:349 | loadSidebarState | Frontend function `loadSidebarState` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:363 | closeMobileSidebar | Frontend function `closeMobileSidebar` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:391 | closeViewDrawer | Frontend function `closeViewDrawer` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:433 | openCreateStudentModal | Frontend function `openCreateStudentModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:453 | openFacultyModal | Frontend function `openFacultyModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:466 | openConfirmModal | Frontend function `openConfirmModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:503 | loadAdminOwnActivity | Frontend function `loadAdminOwnActivity` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:517 | renderAllAdminAvatars | Frontend function `renderAllAdminAvatars` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:530 | loadAdminPortrait | Frontend function `loadAdminPortrait` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:589 | hydrateAdminIdentity | Frontend function `hydrateAdminIdentity` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:672 | markDirtyAndSync | Frontend function `markDirtyAndSync` in `admin.js`. | `admin.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/admin.js:684 | ensureSectionLoaded | Frontend function `ensureSectionLoaded` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:702 | switchSection | Frontend function `switchSection` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:743 | refreshCurrentSection | Frontend function `refreshCurrentSection` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:860 | bindInteractiveCard | Frontend function `bindInteractiveCard` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1015 | openUserActivityModal | Frontend function `openUserActivityModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1035 | renderSparkline | Frontend function `renderSparkline` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1048 | renderRegLineChart | Frontend function `renderRegLineChart` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1136 | loadOverviewActivityFeed | Frontend function `loadOverviewActivityFeed` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1177 | applyStatsWindow | Frontend function `applyStatsWindow` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1199 | formatDelta | Frontend function `formatDelta` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1206 | loadStats | Frontend function `loadStats` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1345 | updateAdmDrawerNav | Frontend function `updateAdmDrawerNav` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1359 | stepAdmDrawer | Frontend function `stepAdmDrawer` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1369 | openStudentDrawer | Frontend function `openStudentDrawer` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1458 | openEditModal | Frontend function `openEditModal` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1470 | buildStudentQueryParams | Frontend function `buildStudentQueryParams` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1483 | syncSelectionBadge | Frontend function `syncSelectionBadge` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1503 | clearStudentSelection | Frontend function `clearStudentSelection` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1520 | renderStudentFilterChips | Frontend function `renderStudentFilterChips` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1543 | renderStudentsTable | Frontend function `renderStudentsTable` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1693 | loadStudents | Frontend function `loadStudents` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1728 | resetSortHeaders | Frontend function `resetSortHeaders` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1758 | renderUsersTable | Frontend function `renderUsersTable` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1848 | loadUsers | Frontend function `loadUsers` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1884 | renderFacultyGrid | Frontend function `renderFacultyGrid` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:1967 | loadFacultyGrid | Frontend function `loadFacultyGrid` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2004 | syncShowcasePreview | Frontend function `syncShowcasePreview` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2030 | renderShowcaseEditorTags | Frontend function `renderShowcaseEditorTags` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2061 | loadAdminShowcase | Frontend function `loadAdminShowcase` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2171 | updateCampusCounter | Frontend function `updateCampusCounter` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2177 | clearCampusQueue | Frontend function `clearCampusQueue` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2189 | renderCampusQueue | Frontend function `renderCampusQueue` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2233 | queueCampusFiles | Frontend function `queueCampusFiles` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2268 | renderCampusGallery | Frontend function `renderCampusGallery` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2439 | loadCampusShowcase | Frontend function `loadCampusShowcase` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2572 | ensureStudentOptions | Frontend function `ensureStudentOptions` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2605 | resetAdminResultForm | Frontend function `resetAdminResultForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2617 | renderAdminResults | Frontend function `renderAdminResults` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2695 | loadAdminResults | Frontend function `loadAdminResults` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2770 | downloadSampleResultsCsv | Frontend function `downloadSampleResultsCsv` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2800 | renderCsvImportReport | Frontend function `renderCsvImportReport` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2873 | syncServiceBadge | Frontend function `syncServiceBadge` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2880 | renderAdminServices | Frontend function `renderAdminServices` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2969 | loadAdminServices | Frontend function `loadAdminServices` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:2995 | resetAdminFeeForm | Frontend function `resetAdminFeeForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3007 | renderAdminFees | Frontend function `renderAdminFees` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3105 | loadAdminFees | Frontend function `loadAdminFees` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3178 | resetAdminCalForm | Frontend function `resetAdminCalForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3189 | renderAdminCalendar | Frontend function `renderAdminCalendar` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3252 | loadAdminCalendar | Frontend function `loadAdminCalendar` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3310 | resetAdminEvtForm | Frontend function `resetAdminEvtForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3321 | renderAdminEvents | Frontend function `renderAdminEvents` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3432 | loadAdminEvents | Frontend function `loadAdminEvents` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3492 | resetAdminMentorForm | Frontend function `resetAdminMentorForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3513 | renderAdminMentors | Frontend function `renderAdminMentors` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3662 | loadAdminMentors | Frontend function `loadAdminMentors` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3728 | renderBellList | Frontend function `renderBellList` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3738 | renderAdminAnnouncements | Frontend function `renderAdminAnnouncements` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3826 | loadAnnouncements | Frontend function `loadAnnouncements` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3840 | syncAnnCharMeter | Frontend function `syncAnnCharMeter` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3850 | resetAnnForm | Frontend function `resetAnnForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3897 | applyStudentFiltersFromForm | Frontend function `applyStudentFiltersFromForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3915 | resetStudentFilters | Frontend function `resetStudentFilters` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3928 | applyUserFiltersFromForm | Frontend function `applyUserFiltersFromForm` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3942 | resetUserFilters | Frontend function `resetUserFilters` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:3964 | validateStudentPayload | Frontend function `validateStudentPayload` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4235 | buildExportQuery | Frontend function `buildExportQuery` in `admin.js`. | `admin.js` / portal UI | Not directly isolated (related controls verified) |
| public/js/admin.js:4244 | renderExportScopeChips | Frontend function `renderExportScopeChips` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4257 | refreshExportEstimate | Frontend function `refreshExportEstimate` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4283 | renderSecurityStackedChart | Frontend function `renderSecurityStackedChart` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4343 | resetSecurityLogFilters | Frontend function `resetSecurityLogFilters` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4350 | renderSecurityFilterChips | Frontend function `renderSecurityFilterChips` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4367 | renderSecurityLogTable | Frontend function `renderSecurityLogTable` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4412 | loadSecurityLog | Frontend function `loadSecurityLog` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |
| public/js/admin.js:4485 | runCsvExport | Frontend function `runCsvExport` in `admin.js`. | `admin.js` / portal UI | Works (browser E2E verified) |

### Frontend Event Listeners (302)
| File:Line | Listener | Description | Scope | Status |
| --- | --- | --- | --- | --- |
| public/js/api.js:300 | closeBtn.click | Handles `click` event on `closeBtn`. | `api.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/api.js:304 | toast.mouseenter | Handles `mouseenter` event on `toast`. | `api.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/api.js:308 | toast.mouseleave | Handles `mouseleave` event on `toast`. | `api.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:52 | document.visibilitychange | Handles `visibilitychange` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:300 | img.load | Handles `load` event on `img`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:309 | img.error | Handles `error` event on `img`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:463 | btnEl.click | Handles `click` event on `btnEl`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:517 | document.keydown | Handles `keydown` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:586 | inputEl.input | Handles `input` event on `inputEl`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:602 | btn.click | Handles `click` event on `btn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:623 | btnEl.click | Handles `click` event on `btnEl`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:762 | bellBtn.click | Handles `click` event on `bellBtn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:777 | userBtn.click | Handles `click` event on `userBtn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:788 | document.click | Handles `click` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:800 | document.keydown | Handles `keydown` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:871 | btn.click | Handles `click` event on `btn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:937 | input.input | Handles `input` event on `input`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:942 | input.keydown | Handles `keydown` event on `input`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:957 | btn.click | Handles `click` event on `btn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:958 | backdrop.click | Handles `click` event on `backdrop`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:962 | document.keydown | Handles `keydown` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:983 | window.scroll | Handles `scroll` event on `window`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1018 | window.scroll | Handles `scroll` event on `window`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1019 | window.keydown | Handles `keydown` event on `window`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1049 | tab.click | Handles `click` event on `tab`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1050 | tab.keydown | Handles `keydown` event on `tab`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1128 | container.pointerover | Handles `pointerover` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1129 | container.mouseover | Handles `mouseover` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1130 | container.focusin | Handles `focusin` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1134 | container.pointerleave | Handles `pointerleave` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1135 | container.focusout | Handles `focusout` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1140 | container.click | Handles `click` event on `container`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1153 | window.resize | Handles `resize` event on `window`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1183 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1187 | btn.click | Handles `click` event on `btn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1196 | document.click | Handles `click` event on `document`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1286 | img.error | Handles `error` event on `img`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1561 | b.click | Handles `click` event on `b`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1562 | b.click | Handles `click` event on `b`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1563 | modalBackdrop.click | Handles `click` event on `modalBackdrop`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1566 | applyBtn.click | Handles `click` event on `applyBtn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1589 | btn.click | Handles `click` event on `btn`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/ui.js:1590 | inputEl.change | Handles `change` event on `inputEl`. | `ui.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/login.js:1 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `login.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/login.js:24 | forgotPwBtn.click | Handles `click` event on `forgotPwBtn`. | `login.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/login.js:37 | form.submit | Handles `submit` event on `form`. | `login.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/register.js:1 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `register.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/register.js:85 | form.submit | Handles `submit` event on `form`. | `register.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:43 | img.load | Handles `load` event on `img`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:51 | img.error | Handles `error` event on `img`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:103 | img.load | Handles `load` event on `img`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:111 | img.error | Handles `error` event on `img`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:125 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/marquee.js:156 | window.resize | Handles `resize` event on `window`. | `marquee.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:191 | window.scroll | Handles `scroll` event on `window`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:368 | window.beforeunload | Handles `beforeunload` event on `window`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:393 | document.visibilitychange | Handles `visibilitychange` event on `document`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:856 | resSemesterFilter.change | Handles `change` event on `resSemesterFilter`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:938 | stuServiceForm.submit | Handles `submit` event on `stuServiceForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1096 | document.getElementById('calPrevMonthBtn').click | Handles `click` event on `document.getElementById('calPrevMonthBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1101 | document.getElementById('calNextMonthBtn').click | Handles `click` event on `document.getElementById('calNextMonthBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1106 | document.getElementById('calTodayBtn').click | Handles `click` event on `document.getElementById('calTodayBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1111 | calShowMonthBtn.click | Handles `click` event on `calShowMonthBtn`. | `dashboard.js` runtime | Not tested (print/optional shortcut) |
| public/js/dashboard.js:1115 | calCatFilter.change | Handles `change` event on `calCatFilter`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1330 | stuMentorForm.submit | Handles `submit` event on `stuMentorForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1389 | document.getElementById('closeFeePayBtn').click | Handles `click` event on `document.getElementById('closeFeePayBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1390 | document.getElementById('cancelFeePayBtn').click | Handles `click` event on `document.getElementById('cancelFeePayBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1391 | feePayBackdrop.click | Handles `click` event on `feePayBackdrop`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1393 | document.getElementById('closeFeeReceiptBtn').click | Handles `click` event on `document.getElementById('closeFeeReceiptBtn')`. | `dashboard.js` runtime | Not tested (print/optional shortcut) |
| public/js/dashboard.js:1394 | document.getElementById('dismissFeeReceiptBtn').click | Handles `click` event on `document.getElementById('dismissFeeReceiptBtn')`. | `dashboard.js` runtime | Not tested (print/optional shortcut) |
| public/js/dashboard.js:1395 | feeReceiptBackdrop.click | Handles `click` event on `feeReceiptBackdrop`. | `dashboard.js` runtime | Not tested (print/optional shortcut) |
| public/js/dashboard.js:1505 | feePayForm.submit | Handles `submit` event on `feePayForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1533 | feeStatusFilter.change | Handles `change` event on `feeStatusFilter`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1670 | changeCoverBtn.click | Handles `click` event on `changeCoverBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1671 | closeCoverModalBtn.click | Handles `click` event on `closeCoverModalBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1672 | cancelCoverBtn.click | Handles `click` event on `cancelCoverBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1674 | coverPickerBackdrop.click | Handles `click` event on `coverPickerBackdrop`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1679 | applyCoverBtn.click | Handles `click` event on `applyCoverBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1710 | stayEditingBtn.click | Handles `click` event on `stayEditingBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1717 | discardLeaveBtn.click | Handles `click` event on `discardLeaveBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1727 | window.hashchange | Handles `hashchange` event on `window`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1739 | btn.click | Handles `click` event on `btn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1746 | pill.click | Handles `click` event on `pill`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1761 | document.getElementById(id).click | Handles `click` event on `document.getElementById(id)`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1764 | document.getElementById('copyRegBtn').click | Handles `click` event on `document.getElementById('copyRegBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1767 | document.getElementById('copyEmailBtn').click | Handles `click` event on `document.getElementById('copyEmailBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1771 | document.getElementById('menuProfileBtn').click | Handles `click` event on `document.getElementById('menuProfileBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1775 | document.getElementById('menuPasswordBtn').click | Handles `click` event on `document.getElementById('menuPasswordBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1779 | document.getElementById('bellViewAllBtn').click | Handles `click` event on `document.getElementById('bellViewAllBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1783 | document.getElementById('logoutBtn').click | Handles `click` event on `document.getElementById('logoutBtn')`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1784 | document.getElementById('printIdBtn').click | Handles `click` event on `document.getElementById('printIdBtn')`. | `dashboard.js` runtime | Not tested (print/optional shortcut) |
| public/js/dashboard.js:1796 | editProfileForm.input | Handles `input` event on `editProfileForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1797 | resetProfileBtn.click | Handles `click` event on `resetProfileBtn`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1803 | editProfileForm.submit | Handles `submit` event on `editProfileForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1911 | photoDropzone.click | Handles `click` event on `photoDropzone`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1912 | photoDropzone.keydown | Handles `keydown` event on `photoDropzone`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1918 | photoDropzone.dragover | Handles `dragover` event on `photoDropzone`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1922 | photoDropzone.dragleave | Handles `dragleave` event on `photoDropzone`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1923 | photoDropzone.drop | Handles `drop` event on `photoDropzone`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1934 | photoInput.change | Handles `change` event on `photoInput`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:1936 | photoForm.submit | Handles `submit` event on `photoForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/dashboard.js:2000 | changePasswordForm.submit | Handles `submit` event on `changePasswordForm`. | `dashboard.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:158 | window.beforeunload | Handles `beforeunload` event on `window`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:177 | facViewTableBtn.click | Handles `click` event on `facViewTableBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:178 | facViewCardsBtn.click | Handles `click` event on `facViewCardsBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:201 | btn.click | Handles `click` event on `btn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:396 | tabDirBtn.click | Handles `click` event on `tabDirBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:397 | tabMentorBtn.click | Handles `click` event on `tabMentorBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:398 | tabAnnBtn.click | Handles `click` event on `tabAnnBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:399 | tabProfileBtn.click | Handles `click` event on `tabProfileBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:400 | document.getElementById('heroMentorsBtn').click | Handles `click` event on `document.getElementById('heroMentorsBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:401 | document.getElementById('menuFacProfileBtn').click | Handles `click` event on `document.getElementById('menuFacProfileBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:405 | document.getElementById('heroProfileBtn').click | Handles `click` event on `document.getElementById('heroProfileBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:406 | document.getElementById('facProfCopyEmailBtn').click | Handles `click` event on `document.getElementById('facProfCopyEmailBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:409 | document.getElementById('facCoverCopyEmailBtn').click | Handles `click` event on `document.getElementById('facCoverCopyEmailBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:412 | document.getElementById('facProfChangePwBtn').click | Handles `click` event on `document.getElementById('facProfChangePwBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:416 | document.getElementById('facultyIdPrintBtn').click | Handles `click` event on `document.getElementById('facultyIdPrintBtn')`. | `faculty.js` runtime | Not tested (print/optional shortcut) |
| public/js/faculty.js:417 | document.getElementById('facProfActRefreshBtn').click | Handles `click` event on `document.getElementById('facProfActRefreshBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:422 | facProfileForm.submit | Handles `submit` event on `facProfileForm`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:445 | window.hashchange | Handles `hashchange` event on `window`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:560 | facMentorProfileForm.submit | Handles `submit` event on `facMentorProfileForm`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:588 | facMntStatusFilter.change | Handles `change` event on `facMntStatusFilter`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:594 | heroPublishAnnBtn.click | Handles `click` event on `heroPublishAnnBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:610 | facDrawerAvatarBtn.click | Handles `click` event on `facDrawerAvatarBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:619 | document.getElementById('closeFacPhotoLightboxBtn').click | Handles `click` event on `document.getElementById('closeFacPhotoLightboxBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:620 | facPhotoLightboxBackdrop.click | Handles `click` event on `facPhotoLightboxBackdrop`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:631 | document.getElementById('closeDrawerBtn').click | Handles `click` event on `document.getElementById('closeDrawerBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:632 | detailDrawerBackdrop.click | Handles `click` event on `detailDrawerBackdrop`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:641 | document.getElementById(id).click | Handles `click` event on `document.getElementById(id)`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:650 | document.getElementById('cancelDelAnnBtn').click | Handles `click` event on `document.getElementById('cancelDelAnnBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:674 | document.getElementById('menuChangePwBtn').click | Handles `click` event on `document.getElementById('menuChangePwBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:679 | document.getElementById('closePwModalBtn').click | Handles `click` event on `document.getElementById('closePwModalBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:680 | document.getElementById('cancelPwBtn').click | Handles `click` event on `document.getElementById('cancelPwBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:681 | pwModalBackdrop.click | Handles `click` event on `pwModalBackdrop`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:685 | document.getElementById('logoutBtn').click | Handles `click` event on `document.getElementById('logoutBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:686 | document.getElementById('bellGoAnnBtn').click | Handles `click` event on `document.getElementById('bellGoAnnBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:725 | drawerPrevBtn.click | Handles `click` event on `drawerPrevBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:726 | drawerNextBtn.click | Handles `click` event on `drawerNextBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1115 | facAnnBody.input | Handles `input` event on `facAnnBody`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1125 | facAnnSearchInput.input | Handles `input` event on `facAnnSearchInput`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1140 | facAnnCancelEditBtn.click | Handles `click` event on `facAnnCancelEditBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1142 | facultyAnnForm.submit | Handles `submit` event on `facultyAnnForm`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1180 | document.getElementById('confirmDelAnnBtn').click | Handles `click` event on `document.getElementById('confirmDelAnnBtn')`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1194 | changePwModalForm.submit | Handles `submit` event on `changePwModalForm`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1231 | filterForm.submit | Handles `submit` event on `filterForm`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1252 | searchInput.input | Handles `input` event on `searchInput`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1253 | departmentInput.input | Handles `input` event on `departmentInput`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1255 | yearSelect.change | Handles `change` event on `yearSelect`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1261 | statusSelect.change | Handles `change` event on `statusSelect`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1262 | sortSelect.change | Handles `change` event on `sortSelect`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1263 | facLimitSelect.change | Handles `change` event on `facLimitSelect`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1266 | btn.click | Handles `click` event on `btn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1275 | resetFilterBtn.click | Handles `click` event on `resetFilterBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1283 | prevPageBtn.click | Handles `click` event on `prevPageBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1284 | nextPageBtn.click | Handles `click` event on `nextPageBtn`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1289 | document.keydown | Handles `keydown` event on `document`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/faculty.js:1304 | target.beforeinput | Handles `beforeinput` event on `target`. | `faculty.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1 | document.DOMContentLoaded | Handles `DOMContentLoaded` event on `document`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:312 | btn.click | Handles `click` event on `btn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:314 | backdrop.click | Handles `click` event on `backdrop`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:336 | document.click | Handles `click` event on `document`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:341 | window.scroll | Handles `scroll` event on `window`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:342 | window.resize | Handles `resize` event on `window`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:347 | window.beforeunload | Handles `beforeunload` event on `window`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:369 | sidebarToggleBtn.click | Handles `click` event on `sidebarToggleBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:380 | sidebarBackdrop.click | Handles `click` event on `sidebarBackdrop`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:383 | document.getElementById('shortcutsHelpBtn').click | Handles `click` event on `document.getElementById('shortcutsHelpBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:398 | document.getElementById('closeViewDrawerBtn').click | Handles `click` event on `document.getElementById('closeViewDrawerBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:399 | viewDrawerBackdrop.click | Handles `click` event on `viewDrawerBackdrop`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:402 | drawerAvatarBtn.click | Handles `click` event on `drawerAvatarBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:439 | document.getElementById('openCreateStudentBtn').click | Handles `click` event on `document.getElementById('openCreateStudentBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:440 | document.getElementById('overviewCreateStuBtn').click | Handles `click` event on `document.getElementById('overviewCreateStuBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:459 | document.getElementById('openCreateFacultyBtn').click | Handles `click` event on `document.getElementById('openCreateFacultyBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:460 | document.getElementById('overviewCreateFacBtn').click | Handles `click` event on `document.getElementById('overviewCreateFacBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:487 | document.getElementById('menuChangePwBtn').click | Handles `click` event on `document.getElementById('menuChangePwBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:491 | document.getElementById('menuAdminProfileBtn').click | Handles `click` event on `document.getElementById('menuAdminProfileBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:495 | document.getElementById('sidebarProfileBtn').click | Handles `click` event on `document.getElementById('sidebarProfileBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:496 | document.getElementById('admProfChangePwBtn').click | Handles `click` event on `document.getElementById('admProfChangePwBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:497 | document.getElementById('admProfCopyEmailBtn').click | Handles `click` event on `document.getElementById('admProfCopyEmailBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:500 | document.getElementById('adminIdPrintBtn').click | Handles `click` event on `document.getElementById('adminIdPrintBtn')`. | `admin.js` runtime | Not tested (print/optional shortcut) |
| public/js/admin.js:501 | document.getElementById('admProfActRefreshBtn').click | Handles `click` event on `document.getElementById('admProfActRefreshBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:648 | admProfileForm.submit | Handles `submit` event on `admProfileForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:753 | window.hashchange | Handles `hashchange` event on `window`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:761 | btn.click | Handles `click` event on `btn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:764 | btn.click | Handles `click` event on `btn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:766 | document.getElementById('viewAllStudentsBtn').click | Handles `click` event on `document.getElementById('viewAllStudentsBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:767 | document.getElementById('bellManageAnnBtn').click | Handles `click` event on `document.getElementById('bellManageAnnBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:771 | document.getElementById('logoutBtn').click | Handles `click` event on `document.getElementById('logoutBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:772 | document.getElementById('sidebarLogoutBtn').click | Handles `click` event on `document.getElementById('sidebarLogoutBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:773 | adminHealthPill.click | Handles `click` event on `adminHealthPill`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:801 | document.keydown | Handles `keydown` event on `document`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:847 | targetInput.beforeinput | Handles `beforeinput` event on `targetInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:863 | el.click | Handles `click` event on `el`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:864 | el.keydown | Handles `keydown` event on `el`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:907 | document.getElementById(id).click | Handles `click` event on `document.getElementById(id)`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:920 | stuSelectedBadge.click | Handles `click` event on `stuSelectedBadge`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:930 | document.getElementById(id).click | Handles `click` event on `document.getElementById(id)`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:935 | document.getElementById('opsServicesCard').click | Handles `click` event on `document.getElementById('opsServicesCard')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:941 | document.getElementById('opsFeeCard').click | Handles `click` event on `document.getElementById('opsFeeCard')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:942 | document.getElementById('opsMentorsCard').click | Handles `click` event on `document.getElementById('opsMentorsCard')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:943 | document.getElementById('opsEventsCard').click | Handles `click` event on `document.getElementById('opsEventsCard')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:945 | document.getElementById('drawerPubResultBtn').click | Handles `click` event on `document.getElementById('drawerPubResultBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:955 | document.getElementById('drawerIssueFeeBtn').click | Handles `click` event on `document.getElementById('drawerIssueFeeBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:965 | document.getElementById('drawerEditBtn').click | Handles `click` event on `document.getElementById('drawerEditBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:972 | document.getElementById('drawerToggleStatusBtn').click | Handles `click` event on `document.getElementById('drawerToggleStatusBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:994 | document.getElementById('drawerDeleteBtn').click | Handles `click` event on `document.getElementById('drawerDeleteBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1124 | hit.mouseenter | Handles `mouseenter` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1125 | hit.focus | Handles `focus` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1126 | hit.mouseleave | Handles `mouseleave` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1127 | hit.blur | Handles `blur` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1187 | overviewRangeSelect.change | Handles `change` event on `overviewRangeSelect`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1366 | admDrawerPrevBtn.click | Handles `click` event on `admDrawerPrevBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1367 | admDrawerNextBtn.click | Handles `click` event on `admDrawerNextBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1509 | document.getElementById('bulkClearBtn').click | Handles `click` event on `document.getElementById('bulkClearBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1510 | document.getElementById('bulkActivateBtn').click | Handles `click` event on `document.getElementById('bulkActivateBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1513 | document.getElementById('bulkDeactivateBtn').click | Handles `click` event on `document.getElementById('bulkDeactivateBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1516 | document.getElementById('bulkDeleteBtn').click | Handles `click` event on `document.getElementById('bulkDeleteBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1679 | stuSelectAll.change | Handles `change` event on `stuSelectAll`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1739 | btn.click | Handles `click` event on `btn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1751 | densityToggleBtn.click | Handles `click` event on `densityToggleBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1792 | sel.change | Handles `change` event on `sel`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:1815 | swInput.change | Handles `change` event on `swInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2086 | el.input | Handles `input` event on `el`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2087 | el.change | Handles `change` event on `el`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2088 | el.change | Handles `change` event on `el`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2092 | scAddPartnerForm.submit | Handles `submit` event on `scAddPartnerForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2115 | scSaveBtn.click | Handles `click` event on `scSaveBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2455 | csDropzone.click | Handles `click` event on `csDropzone`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2456 | csDropzone.keydown | Handles `keydown` event on `csDropzone`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2462 | csDropzone.dragover | Handles `dragover` event on `csDropzone`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2466 | csDropzone.dragleave | Handles `dragleave` event on `csDropzone`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2467 | csDropzone.drop | Handles `drop` event on `csDropzone`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2472 | csFileInput.change | Handles `change` event on `csFileInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2478 | csClearQueueBtn.click | Handles `click` event on `csClearQueueBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2488 | csUploadBtn.click | Handles `click` event on `csUploadBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2615 | admResCancelEditBtn.click | Handles `click` event on `admResCancelEditBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2708 | admResultForm.submit | Handles `submit` event on `admResultForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2752 | admResFilterStu.change | Handles `change` event on `admResFilterStu`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2753 | admResFilterSem.change | Handles `change` event on `admResFilterSem`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2765 | document.getElementById('admResFocusCsvBtn').click | Handles `click` event on `document.getElementById('admResFocusCsvBtn')`. | `admin.js` runtime | Not tested (print/optional shortcut) |
| public/js/admin.js:2797 | document.getElementById('admResSampleCsvBtn').click | Handles `click` event on `document.getElementById('admResSampleCsvBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2798 | document.getElementById('admResCsvTemplateBtn').click | Handles `click` event on `document.getElementById('admResCsvTemplateBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2821 | admResultCsvForm.submit | Handles `submit` event on `admResultCsvForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:2980 | admSvcStatusFilter.change | Handles `change` event on `admSvcStatusFilter`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3005 | admFeeCancelEditBtn.click | Handles `click` event on `admFeeCancelEditBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3122 | admFeeForm.submit | Handles `submit` event on `admFeeForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3165 | admFeeStatusFilter.change | Handles `change` event on `admFeeStatusFilter`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3187 | admCalCancelEditBtn.click | Handles `click` event on `admCalCancelEditBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3261 | admCalForm.submit | Handles `submit` event on `admCalForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3319 | admEvtCancelEditBtn.click | Handles `click` event on `admEvtCancelEditBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3441 | admEvtForm.submit | Handles `submit` event on `admEvtForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3501 | admMntCancelEditBtn.click | Handles `click` event on `admMntCancelEditBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3503 | admMntPrefillFac.change | Handles `change` event on `admMntPrefillFac`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3683 | admMntForm.submit | Handles `submit` event on `admMntForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3835 | annSearchInput.input | Handles `input` event on `annSearchInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3848 | admAnnBodyInput.input | Handles `input` event on `admAnnBodyInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3859 | admAnnCancelBtn.click | Handles `click` event on `admAnnCancelBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3861 | adminAnnForm.submit | Handles `submit` event on `adminAnnForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3909 | studentFilterForm.submit | Handles `submit` event on `studentFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3910 | studentFilterForm[field].change | Handles `change` event on `studentFilterForm[field]`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3912 | studentFilterForm.search.input | Handles `input` event on `studentFilterForm.search`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3913 | studentFilterForm.department.input | Handles `input` event on `studentFilterForm.department`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3922 | stuResetBtn.click | Handles `click` event on `stuResetBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3923 | stuPrevBtn.click | Handles `click` event on `stuPrevBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3924 | stuNextBtn.click | Handles `click` event on `stuNextBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3937 | userFilterForm.submit | Handles `submit` event on `userFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3938 | userFilterForm.isActive.change | Handles `change` event on `userFilterForm.isActive`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3939 | userFilterForm.limit.change | Handles `change` event on `userFilterForm.limit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3940 | userFilterForm.search.input | Handles `input` event on `userFilterForm.search`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3948 | usrResetBtn.click | Handles `click` event on `usrResetBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3949 | usrPrevBtn.click | Handles `click` event on `usrPrevBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3950 | usrNextBtn.click | Handles `click` event on `usrNextBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3955 | facultyFilterForm.submit | Handles `submit` event on `facultyFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3956 | facSearchInput.input | Handles `input` event on `facSearchInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3957 | facStatusSelect.change | Handles `change` event on `facStatusSelect`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3958 | document.getElementById('facResetBtn').click | Handles `click` event on `document.getElementById('facResetBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:3983 | editStudentForm.submit | Handles `submit` event on `editStudentForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4022 | confirmDeleteBtn.click | Handles `click` event on `confirmDeleteBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4119 | createStudentForm.submit | Handles `submit` event on `createStudentForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4156 | createFacultyForm.submit | Handles `submit` event on `createFacultyForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4204 | changePwModalForm.submit | Handles `submit` event on `changePwModalForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4269 | exportFilterForm.input | Handles `input` event on `exportFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4270 | exportFilterForm.change | Handles `change` event on `exportFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4271 | document.getElementById('expResetBtn').click | Handles `click` event on `document.getElementById('expResetBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4272 | document.getElementById('expPresetActive').click | Handles `click` event on `document.getElementById('expPresetActive')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4273 | document.getElementById('expPresetInactive').click | Handles `click` event on `document.getElementById('expPresetInactive')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4274 | document.getElementById('expCopyDirectoryBtn').click | Handles `click` event on `document.getElementById('expCopyDirectoryBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4329 | hit.mouseenter | Handles `mouseenter` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4330 | hit.focus | Handles `focus` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4331 | hit.mouseleave | Handles `mouseleave` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4332 | hit.blur | Handles `blur` event on `hit`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4456 | secLogDaysSelect.change | Handles `change` event on `secLogDaysSelect`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4463 | secLogSearchForm.submit | Handles `submit` event on `secLogSearchForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4469 | secLogSearchInput.input | Handles `input` event on `secLogSearchInput`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4475 | secLogResetBtn.click | Handles `click` event on `secLogResetBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4480 | secLogPrevBtn.click | Handles `click` event on `secLogPrevBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4481 | secLogNextBtn.click | Handles `click` event on `secLogNextBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4496 | exportCsvBtn.click | Handles `click` event on `exportCsvBtn`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4497 | document.getElementById('overviewExportBtn').click | Handles `click` event on `document.getElementById('overviewExportBtn')`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |
| public/js/admin.js:4500 | exportFilterForm.submit | Handles `submit` event on `exportFilterForm`. | `admin.js` runtime | Works (browser E2E / page lifecycle verified) |

---

## Unmodified Unused Code / Assets List (Preserved for Your Decision)

- Unused CSS selectors: `.showcase-marquee-track` (`public/css/style.css:2807`), `.aurora-mini-card.aurora-left` / `.aurora-right` (`style.css:5335, 5339, 5843, 5844`).
- Unused SVG sprite symbol: `<symbol id="pin">` (`public/assets/icons.svg:163`).
- Unused static files: `public/assets/campus/campus-aerial.jpg`, `public/assets/campus/campus-building.jpg`, `public/assets/default-profile.svg`.
