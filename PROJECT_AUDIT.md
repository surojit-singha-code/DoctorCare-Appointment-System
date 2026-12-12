# Doctor Care Appointment System – Project Audit Report

## 1. Executive Summary

This document audits the existing **Doctor Care Appointment System** (`Doctor Care`) codebase (`backend/` Express + Mongoose/MongoDB, `frontend/` React 19 + Vite). While the project has a clean starter structure, multi-language foundation (`en`, `bn`, `hi`, `mr`), and basic JWT auth + MongoDB booking, it currently lacks role isolation, complete clinical/administrative workflows, relational models for prescriptions/reviews/notifications/specializations, and critical safeguards in the backend APIs.

---

## 2. Existing Architecture Overview

### Backend (`backend/`)
- **Entry:** `server.js` (Express 5, CORS, JSON parsing, mounts `/api/auth`, `/api/doctors`, `/api/appointments`, `/api/profile`, `/api/admin`).
- **Database:** MongoDB via Mongoose (`config/db.js`). Existing collections verified: `users` (3 demo accounts), `doctors` (4 seeded doctors), `appointments` (4 historical records).
- **Models:**
  - `User`: `name`, `email`, `phone`, `password`, `language`, `profile` (`age`, `height`, `weight`, `bloodGroup`, `address`), `role` (`user | doctor | admin`).
  - `Doctor`: `user`, `name`, `specialization`, `qualification`, `experience`, `hospital`, `location`, `consultationFee`, `rating`, `image`, `availableSlots`.
  - `Appointment`: `patient`, `doctor`, `date`, `time`, `reason`, `status` (`Upcoming | Completed | Cancelled`), partial unique index `{ doctor, date, time }` where `status: "Upcoming"`.
- **Middleware:** `authMiddleware.js` (`protect`), `adminMiddleware.js` (`adminOnly`), `roleMiddleware.js` (`role(name)`).

### Frontend (`frontend/src/`)
- **Router:** `App.jsx` wraps every route inside `Layout.jsx` (`Navbar` + `Outlet` + `Footer`).
- **Pages:** `Home`, `Doctors`, `DoctorProfile`, `Appointment`, `MyAppointments`, `Profile`, `DoctorDashboard`, `AdminDashboard`, `Login`, `Register`, `About`, `Emergency`, `NotFound`.
- **State:** `AuthProvider` (stores `doctorcare_user` and `doctorcare_token` in `localStorage`), `LanguageProvider` (`en`, `bn`, `hi`, `mr`).

---

## 3. Identified Problems & Gaps

### A. Critical Role-Based Navigation & Isolation Bugs
1. **Shared Public Navbar for All Roles:** `Navbar.jsx` renders `Home`, `Doctors`, `About`, and `Emergency` for **Doctor** and **Admin** users. Doctors and Admins can navigate to patient booking pages (`/`, `/doctors`, `/doctor/:id`), violating strict panel separation.
2. **No Dedicated Patient Dashboard:** Patients log in and are sent to the public marketing `Home` page (`/`) with no appointment summary, next visit card, medical records, notifications, or profile overview.
3. **Minimal Single-Page Dashboards:** `DoctorDashboard.jsx` (61 lines) and `AdminDashboard.jsx` (64 lines) lack dedicated sidebars, clinical/admin sub-pages, analytics, and multi-workflow forms.
4. **Inconsistent Redirects:** `ProtectedRoute.jsx` redirects unauthorized roles to `/` instead of their own role dashboard. `Register.jsx` redirects logged-in users to `/` regardless of role.

### B. Broken & Incomplete Admin Functionality
1. **Broken Remove Doctor (`DELETE /api/admin/doctors/:id`):**
   - Rejects with HTTP `403` whenever `doctor.user != null` and HTTP `409` whenever any appointment exists.
   - Performs hard `findByIdAndDelete` instead of safe deactivation / soft deletion, leaving no way to deactivate an active doctor or hide them from public search without destroying history.
   - `AdminDashboard.jsx` calls `window.confirm` and does not show structured error/success feedback or preserve history safely.
2. **Incomplete Add Doctor (`POST /api/doctors`):**
   - Creates a `Doctor` record with raw `req.body` and no linked `User` account/login credentials, no specialization validation, and no duplicate email protection.
3. **Missing Admin Modules:** No Doctor Edit/Approve/Reject/Activate/Deactivate, no Patient Management (status toggle, history), no Specialization Management, no Review Moderation with audit trail, no Analytics/Charts/CSV Export, no Platform Settings.

### C. Incomplete Doctor Panel & Scheduling
1. **Flat Slot Array Only:** `Doctor.availableSlots` is a plain `[String]` array. There is no support for working days, working hours, slot duration, break times, holidays/unavailable dates, or blocking individual slots.
2. **Missing Appointment Actions:** Doctors can only mark `Completed` or `Cancelled` — no `Pending` -> `Confirmed` (Accept) / `Rejected` workflow, no reschedule, no consultation remarks, no cancellation reason.
3. **No Patient Management or Clinical Tools:** Doctors cannot view their treated patients, medical history, or write structured diagnoses and prescriptions (medicines, dosage, frequency, duration, follow-up date).
4. **No Earnings, Reviews, Profile Edit, Notifications, or Settings pages.**

### D. Incomplete Patient Panel Features
1. **Doctor Discovery (`Doctors.jsx`):** Missing filters for experience, consultation fee, and availability, and missing sort by rating. Inactive/unapproved doctors are not filtered out on the backend.
2. **Doctor Profile (`DoctorProfile.jsx`):** Missing biography, languages, available days, and patient ratings/reviews.
3. **Booking (`Appointment.jsx`):** Missing symptoms/medical notes, holiday/blocked-slot checks, and availability validation against doctor working days/hours.
4. **My Appointments (`MyAppointments.jsx`):** Missing reschedule, view details modal, view prescription, view doctor remarks, and submit rating/review after completion.
5. **Profile (`Profile.jsx`):** Uses `window.confirm`, lacks `name`, `email`, `phone`, `dob`, `gender`, `emergencyContact`, `avatar`, password update, and appointment history; `DELETE /api/profile` wipes the entire subdocument unnecessarily.
6. **Missing Medical Records & Notifications:** No patient medical records/document uploads or notification center.

### E. Security & Backend Integrity Gaps
1. **JWT Trust Without DB Verification:** `authMiddleware.js` (`protect`) trusts the decoded JWT payload without checking if the user exists in MongoDB or if `user.isActive === false`. Deactivated users retain API access until token expiry.
2. **Duplicate Role Guards:** Both `adminMiddleware.js` and `roleMiddleware.js` exist and are used inconsistently.
3. **Unscoped Patient Routes:** `GET /api/appointments/my`, `GET /api/appointments/booked-slots`, and `PUT /api/appointments/:id/cancel` only check `protect`, not `role("user")` (or explicit allowed roles).
4. **Partial Index Gap:** `Appointment` unique slot index only guards `{ status: "Upcoming" }`, which would allow double-booking if `"Pending"` or `"Confirmed"` statuses are introduced without updating the partial filter expression.
5. **No Input Sanitization / Field Whitelisting on `createDoctor`:** `Doctor.create(req.body)` passes arbitrary request body fields directly to Mongoose.
6. **Use of `window.confirm`:** Browser native `confirm()` dialogs in `Profile.jsx`, `DoctorDashboard.jsx`, and `AdminDashboard.jsx` instead of the accessible `ConfirmDialog` component.

---

## 4. Audit Summary Verdict

The existing MongoDB data (`users`, `doctors`, `appointments`) must be preserved intact via additive schema extensions and safe index migrations. Upgrading the system requires:
- Hardening authentication (`protect` DB verification + `isActive` enforcement) and role-isolated routes.
- Extending existing models and adding `Specialization`, `Prescription`, `MedicalRecord`, `Review`, `Notification`, and `PlatformSetting`.
- Building three completely isolated dashboard layouts (`PatientLayout`, `DoctorLayout`, `AdminLayout`) with distinct visual identities, full backend synchronization, charts, toasts, confirmation dialogs, and comprehensive automated verification.
