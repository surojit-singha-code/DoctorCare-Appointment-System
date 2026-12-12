# Doctor Care Appointment System — API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <JWT_TOKEN>`

---

## 1. Public & Auth Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Health check (`Doctor Care Appointment System API running`) |
| `GET` | `/api/public/info` | Public | Platform contact info, emergency helplines, languages, active specializations |
| `POST` | `/api/auth/register` | Public | Register a new patient account (`role: "user"`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return `{ token, user }` |
| `GET` | `/api/auth/me` | Authenticated | Return current user and linked doctor profile |
| `PUT` | `/api/auth/change-password` | Authenticated | Update password (`{ currentPassword, newPassword }`) |
| `PUT` | `/api/auth/settings` | Authenticated | Update language & notification preferences |

---

## 2. Doctor Discovery & Booking Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/doctors` | Public | List active, approved doctors (`search`, `specialization`, `minExperience`, `maxFee`, `availableDay`, `sortBy`) |
| `GET` | `/api/doctors/:id` | Public | Get doctor details and published reviews |
| `GET` | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Public | Check date availability, holidays, blocked slots, booked slots, and past slots |
| `POST` | `/api/appointments` | Patient (`user`) | Book appointment (`{ doctor, date, time, reason, symptoms, medicalNotes }`) |
| `GET` | `/api/appointments/my` | Patient (`user`) | List patient's appointments with doctor, prescription, and review |
| `GET` | `/api/appointments/booked-slots?doctorId=&date=` | Authenticated | List unavailable slot strings for a date |
| `GET` | `/api/appointments/:id` | Owner / Doctor / Admin | Get full appointment details |
| `PUT` | `/api/appointments/:id/cancel` | Patient (`user`) | Cancel active appointment with optional `reason` |
| `PUT` | `/api/appointments/:id/reschedule` | Patient (`user`) | Reschedule active appointment to `{ date, time }` |

---

## 3. Patient Portal Endpoints (`/api/patient`, role: `user`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/patient/dashboard` | KPIs, next appointment, recently booked doctors, profile summary |
| `GET` | `/api/patient/profile` | Full patient profile |
| `PUT` | `/api/patient/profile` | Update name, phone, avatar, DOB, age, gender, blood group, height, weight, address, emergency contact |
| `DELETE` | `/api/patient/profile/optional` | Clear optional profile fields without deleting account |
| `GET` | `/api/patient/records` | Uploaded documents, prescriptions, and completed consultations |
| `POST` | `/api/patient/records` | Upload medical document (`title`, `recordType`, `description`, `fileName`, `fileType`, `fileData`) |
| `DELETE` | `/api/patient/records/:id` | Delete patient-uploaded document |
| `GET` | `/api/patient/prescriptions` | List patient prescriptions |
| `POST` | `/api/patient/reviews` | Submit rating (1–5) & review for a completed appointment |

---

## 4. Doctor Portal Endpoints (`/api/doctor`, role: `doctor`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/doctor/dashboard` | Clinical KPIs, today's & recent appointments, recorded earnings |
| `GET` | `/api/doctor/profile` | Doctor profile & account details |
| `PUT` | `/api/doctor/profile` | Update permitted fields; sensitive credential edits create `pendingCredentialChanges` for Admin |
| `GET` | `/api/doctor/appointments` | List doctor's appointments |
| `PUT` | `/api/doctor/appointments/:id/accept` | Accept `Pending` -> `Confirmed` |
| `PUT` | `/api/doctor/appointments/:id/reject` | Reject `Pending` -> `Rejected` with `reason` |
| `PUT` | `/api/doctor/appointments/:id/complete` | Mark active appointment `Completed` |
| `PUT` | `/api/doctor/appointments/:id/cancel` | Cancel active appointment with `reason` |
| `PUT` | `/api/doctor/appointments/:id/reschedule` | Reschedule active appointment to `{ date, time }` |
| `PUT` | `/api/doctor/appointments/:id/remarks` | Save `diagnosis` & `doctorRemarks` |
| `GET` | `/api/doctor/patients` | List patients who booked with this doctor |
| `GET` | `/api/doctor/patients/:patientId` | Authorized patient history, prescriptions & records |
| `GET` | `/api/doctor/availability` | Get working days, hours, duration, breaks, holidays, blocked slots |
| `PUT` | `/api/doctor/availability` | Update schedule & regenerate slots (rejects `409` on confirmed appointment conflicts) |
| `POST` / `DELETE` | `/api/doctor/availability/block-slot` | Block or unblock `{ date, time, reason }` |
| `GET` / `POST` | `/api/doctor/prescriptions` | List or issue/update prescription for an appointment |
| `GET` | `/api/doctor/reviews` | View reviews & rating summary |
| `PUT` | `/api/doctor/reviews/:id/report` | Flag review for Admin moderation |
| `GET` | `/api/doctor/earnings` | Consultation revenue summary & daily/monthly breakdown |

---

## 5. Admin Portal Endpoints (`/api/admin`, role: `admin`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/admin/overview` | System KPIs, chart series, users, doctors, appointments |
| `GET` / `POST` | `/api/admin/doctors` | List doctors with appointment counts; create doctor (+ optional login account) |
| `PUT` | `/api/admin/doctors/:id` | Edit doctor or approve `pendingCredentialChanges` |
| `PUT` | `/api/admin/doctors/:id/approval` | Approve or Reject doctor registration |
| `DELETE` | `/api/admin/doctors/:id` | Safely deactivate & soft-delete doctor while preserving historical appointments |
| `GET` | `/api/admin/patients` | List registered patients with appointment stats |
| `GET` | `/api/admin/patients/:id` | Administrative patient summary & appointment history |
| `PUT` | `/api/admin/patients/:id/status` | Activate or deactivate patient account |
| `PUT` | `/api/admin/appointments/:id/cancel` | Administratively cancel active appointment with `reason` |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/admin/specializations` | Manage specializations (blocks delete if doctors assigned) |
| `GET` | `/api/admin/reviews` | List all reviews |
| `PUT` | `/api/admin/reviews/:id/moderate` | Set `Published`/`Hidden` with audit trail & rating recalculation |
| `GET` | `/api/admin/reports` | Aggregated analytics |
| `GET` | `/api/admin/reports/export?type=appointments|doctors|patients` | Export CSV report |
| `GET` / `PUT` | `/api/admin/settings` | Manage global platform settings |

---

## 6. Notifications Endpoints (`/api/notifications`, Authenticated)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/notifications` | List user's latest 50 notifications + `unreadCount` |
| `PUT` | `/api/notifications/read-all` | Mark all notifications read |
| `PUT` | `/api/notifications/:id/read` | Mark single notification read |
