# Doctor Care Appointment System – Implementation Plan

## 1. Guiding Principles
- Upgrade the existing codebase incrementally while preserving all existing database records (`users`, `doctors`, `appointments`).
- Keep backend and frontend runnable at every milestone.
- Ensure every UI action maps to real Express + MongoDB operations with strict backend role & ownership verification.
- Keep standalone MongoDB compatibility (`isReplicaSet: false` verified on local MongoDB 8.3.7) with an atomic transaction/fallback helper and database-level unique constraints.

---

## 2. Database & Backend Plan

### Schema Upgrades (Backward-Compatible)
1. **`User` (`backend/models/User.js`)**
   - Preserve `name`, `email`, `phone`, `password`, `language`, `role` (`user | doctor | admin`), `profile`.
   - Add `isActive` (default `true`), `avatar`, `settings`, and expand `profile` with `dob`, `gender`, `emergencyContact`.
2. **`Doctor` (`backend/models/Doctor.js`)**
   - Preserve all existing fields; add `email`, `phone`, `registrationNumber`, `bio`, `languages`, `clinicAddress`, `approvalStatus` (default `"Approved"` for existing docs), `isActive` (default `true`), `isDeleted` (default `false`), `deletedAt`, `totalReviews`, `pendingCredentialChanges`, and structured `availability` (`workingDays`, `startTime`, `endTime`, `slotDuration`, `breakStart`, `breakEnd`, `holidays`, `blockedSlots`).
3. **`Appointment` (`backend/models/Appointment.js`)**
   - Expand `status` enum to `["Pending", "Confirmed", "Upcoming", "Completed", "Cancelled", "Rejected"]`.
   - Safely migrate the partial unique index `{ doctor: 1, date: 1, time: 1 }` to filter `{ status: { $in: ["Pending", "Confirmed", "Upcoming"] } }`.
   - Add `symptoms`, `medicalNotes`, `consultationFee`, `paymentStatus`, `doctorRemarks`, `diagnosis`, `cancellationReason`, `cancelledBy`, `rejectionReason`, `rescheduledFrom`, `prescription` ref, `review` ref.
4. **New Models**
   - `Specialization`: `name`, `description`, `isActive` (auto-seeded idempotently from existing doctors + common specialties).
   - `Prescription`: `appointment`, `patient`, `doctor`, `diagnosis`, `remarks`, `medicines[]`, `advice`, `followUpDate`.
   - `MedicalRecord`: `patient`, `doctor`, `appointment`, `title`, `recordType`, `description`, `fileName`, `fileData`, `fileType`, `uploadedBy`.
   - `Review`: `appointment`, `patient`, `doctor`, `rating`, `comment`, `status`, `reportReason`, `moderationNote`, `moderatedBy`, `moderatedAt`, `auditTrail[]`.
   - `Notification`: `user`, `type`, `title`, `message`, `link`, `isRead`, `relatedAppointment`.
   - `PlatformSetting`: singleton global configuration (`platformName`, `supportEmail`, `supportPhone`, `emergencyHelplines`, `supportedLanguages`, `allowNewRegistrations`).

### Backend API & Middleware Upgrades
- **`authMiddleware.js`**: Verify JWT, load active `User` from DB, reject deleted/deactivated accounts (`401`/`403`).
- **`roleMiddleware.js`**: Unified role guard supporting single or multiple roles; deprecate duplicate `adminMiddleware.js` (re-export for safety or remove unused usages).
- **New/Expanded Route Modules:**
  - `/api/auth`: `register`, `login`, `me`, `change-password`.
  - `/api/doctors`: public active+approved discovery with filters (`search`, `specialization`, `minExperience`, `maxFee`, `availableDay`, `sortBy`), `GET /:id` (with reviews & computed availability), `GET /:id/slots?date=` (computes open slots minus booked/blocked/holiday/past).
  - `/api/appointments`: patient booking (`POST /`), patient list (`GET /my`), booked slots (`GET /booked-slots`), patient cancel (`PUT /:id/cancel`), patient reschedule (`PUT /:id/reschedule`), appointment details (`GET /:id`).
  - `/api/doctor` (Doctor-only endpoints): dashboard summary, profile update & credential change request, appointments list & status transitions (`accept`, `reject`, `complete`, `cancel`, `reschedule`, `remarks`), `patients` & single patient medical history (only for treated patients), `availability` schedule/holiday/slot blocking (checking confirmed appointment conflicts), `prescriptions` CRUD, `reviews`, `earnings` & analytics.
  - `/api/patient` (Patient-only endpoints): dashboard summary, profile CRUD (with safe field clearing, no accidental account deletion), medical records & document upload/delete, prescriptions list, review submission & update.
  - `/api/notifications`: list, unread count, mark read, mark all read (for logged-in user).
  - `/api/admin` (Admin-only endpoints): dashboard overview + chart aggregations, doctor CRUD + approve/reject/activate/deactivate/soft-remove (preserving history), patient list/details/status toggle, appointment list/details/cancel with reason, specialization CRUD (preventing unsafe deletion), reviews moderation + audit trail, reports & CSV export, platform settings CRUD.
  - `/api/public`: public platform settings (emergency contacts, languages) & active specializations list.

---

## 3. Frontend Architecture Plan

### Role-Isolated Layouts & Visual Identities
1. **Guest / Public (`PublicLayout`)**:
   - Landing `Home`, `Doctors`, `DoctorProfile`, `About`, `Emergency`, `Login`, `Register`.
   - Redirects any already-authenticated user away from `/login` and `/register` (and redirects Doctor/Admin away from public patient pages to their dashboards).
2. **Patient Panel (`PatientLayout` — Soft Teal & Warm Mint Patient-Friendly UI)**:
   - Sidebar: `Dashboard`, `Find Doctors`, `My Appointments`, `Medical Records`, `My Profile`, `Notifications`, `About Doctor Care`, `Emergency Help`, `Logout`.
   - Pages: `PatientDashboard`, `Doctors`, `DoctorProfile`, `Appointment`, `MyAppointments`, `MedicalRecords`, `Profile`, `Notifications`, `About`, `Emergency`.
3. **Doctor Panel (`DoctorLayout` — Clinical Deep-Teal / Slate Clinical UI)**:
   - Exact 12-item sidebar: `Dashboard`, `My Profile`, `My Appointments`, `My Patients`, `Availability & Schedule`, `Prescriptions`, `Reviews & Ratings`, `Earnings & Reports`, `Notifications`, `Settings`, `About Doctor Care`, `Logout`.
   - Pages: `DoctorDashboard`, `DoctorMyProfile`, `DoctorAppointments`, `DoctorPatients`, `DoctorAvailability`, `DoctorPrescriptions`, `DoctorReviews`, `DoctorEarnings`, `DoctorNotifications`, `DoctorSettings`, `DoctorAbout`.
4. **Admin Panel (`AdminLayout` — Structured Navy/Emerald Data Management UI)**:
   - Exact 10-item sidebar: `Dashboard`, `Doctor Management`, `Patient Management`, `Appointment Management`, `Specialization Management`, `Reviews Management`, `Reports & Analytics`, `Notifications`, `Settings`, `Logout`.
   - Pages: `AdminDashboard`, `AdminDoctors`, `AdminPatients`, `AdminAppointments`, `AdminSpecializations`, `AdminReviews`, `AdminReports`, `AdminNotifications`, `AdminSettings`.

### Shared UI Components
- `DashboardShell` (reusable responsive sidebar + header + notification badge + language switcher + mobile drawer, parameterized by role theme).
- `ToastProvider` + `useToast` (non-blocking success/error/info notifications).
- `ConfirmDialog` (replaces all `window.confirm` calls, supports neutral/danger variants and optional reason input).
- `Modal` (accessible `<dialog>` wrapper for viewing appointment details, writing prescriptions, rescheduling, editing profiles/doctors, moderating reviews).
- `Charts` (lightweight custom SVG bar, donut, and line/area charts with tooltips — zero heavy external chart dependencies, crisp responsive rendering).
- `StatCard`, `Skeleton` loaders, `EmptyState`, `StatusBadge`.

---

## 4. Verification & Testing Plan
1. Backend automated integration test suite (Node script hitting live Express API + MongoDB) verifying:
   - Role isolation (Patient blocked from Doctor/Admin APIs, Doctor blocked from Admin/Patient APIs, Admin blocked from Patient-only booking).
   - Patient booking -> Doctor sees Pending -> Doctor accepts -> Confirmed -> Doctor completes + writes prescription -> Patient views prescription & submits review -> Doctor views review -> Admin moderates review.
   - Cancellation & Rescheduling synchronization + double-booking prevention (`409`).
   - Admin doctor creation (with login), approval/rejection, activation/deactivation, and safe removal when appointments exist (preserves appointments, hides from public discovery).
   - Conflict prevention when doctor edits availability with existing confirmed appointments.
2. Frontend production build (`npm run build`) and ESLint (`npm run lint`) with zero errors.
3. Live browser/UI verification across Patient, Doctor, and Admin logins.
