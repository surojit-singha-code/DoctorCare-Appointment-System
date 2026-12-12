# Doctor Care Appointment System — Database Documentation

## 1. Database Engine & Safety
- **Engine:** MongoDB 8.3.7 (Mongoose ODM `^9.10.0`)
- **Database URI:** Configured via `MONGO_URI` in `backend/.env` (default local: `mongodb://127.0.0.1:27017/doctorcare`)
- **Transaction Helper (`backend/utils/dbTransaction.js`):** Automatically uses `mongoose.startSession()` + `withTransaction()` on replica sets/mongos, and falls back cleanly on standalone MongoDB while enforcing atomic index constraints.

---

## 2. Collections & Schemas

### `users` (`backend/models/User.js`)
Stores Patient, Doctor, and Admin authentication accounts.
- `name` (String, required)
- `email` (String, required, unique, lowercase)
- `phone` (String, required)
- `password` (String, bcryptjs hash, minlength 6)
- `role` (`"user" | "doctor" | "admin"`, default `"user"`)
- `language` (`"English" | "Bengali" | "Hindi" | "Marathi" | "Tamil" | "Telugu" | "Kannada"`)
- `avatar` (String, base64 data URL or URL)
- `isActive` (Boolean, default `true`)
- `profile`: `{ dob, age, gender, height, weight, bloodGroup, address, emergencyContact: { name, phone, relation } }`
- `settings`: `{ emailNotifications, smsNotifications }`
- `timestamps`: `createdAt`, `updatedAt`

### `doctors` (`backend/models/Doctor.js`)
Stores doctor clinical profiles and scheduling configuration.
- `user` (ObjectId ref `User`, optional/linked for doctor login)
- `name`, `email`, `phone`, `specialization` (required), `qualification`, `registrationNumber`, `experience`, `hospital`, `location`, `clinicAddress`, `bio`, `languages[]`, `consultationFee`, `rating`, `totalReviews`, `image`
- `availableSlots` (`[String]`)
- `availability`: `{ workingDays[], startTime, endTime, slotDuration, breakStart, breakEnd, holidays[], blockedSlots: [{ date, time, reason }] }`
- `approvalStatus` (`"Pending" | "Approved" | "Rejected"`, default `"Approved"`)
- `isActive` (Boolean, default `true`), `isDeleted` (Boolean, default `false`), `deletedAt` (Date)
- `pendingCredentialChanges` (Mixed — pending admin verification)
- **Indexes:** `{ isActive: 1, isDeleted: 1, approvalStatus: 1 }`, `{ specialization: 1 }`

### `appointments` (`backend/models/Appointment.js`)
Links `User` (patient) and `Doctor` with slot & clinical metadata.
- `patient` (ObjectId ref `User`, required)
- `doctor` (ObjectId ref `Doctor`, required)
- `date` (`YYYY-MM-DD`, required), `time` (`HH:MM AM/PM`, required)
- `reason`, `symptoms`, `medicalNotes`
- `consultationFee` (Number snapshot at booking time), `paymentStatus` (`"Pending" | "Recorded" | "Waived"`)
- `status` (`"Pending" | "Confirmed" | "Upcoming" | "Completed" | "Cancelled" | "Rejected"`, default `"Upcoming"`)
- `doctorRemarks`, `diagnosis`, `cancellationReason`, `cancelledBy`, `rejectionReason`
- `rescheduledFrom`: `{ date, time, rescheduledBy, rescheduledAt }`
- `prescription` (ObjectId ref `Prescription`), `review` (ObjectId ref `Review`)
- **Constraints / Indexes:**
  - Unique partial index `unique_active_slot_idx` on `{ doctor: 1, date: 1, time: 1 }` where `status: { $in: ["Pending", "Confirmed", "Upcoming"] }` — prevents double booking at the database level.
  - `{ patient: 1, date: -1 }`, `{ doctor: 1, date: 1 }`.

### `specializations` (`backend/models/Specialization.js`)
- `name` (String, required, unique), `description`, `isActive` (Boolean).

### `prescriptions` (`backend/models/Prescription.js`)
- `appointment` (ObjectId ref `Appointment`, unique), `patient` (ref `User`), `doctor` (ref `Doctor`)
- `diagnosis` (required), `remarks`, `medicines: [{ name, dosage, frequency, duration, instructions }]`, `advice`, `followUpDate`

### `medicalrecords` (`backend/models/MedicalRecord.js`)
- `patient` (ref `User`, required), `doctor` (ref `Doctor`), `appointment` (ref `Appointment`)
- `title`, `recordType` (`"Prescription" | "Lab Report" | "Document" | "Consultation Note"`), `description`, `fileName`, `fileType`, `fileData`, `uploadedBy` (`"patient" | "doctor"`)

### `reviews` (`backend/models/Review.js`)
- `appointment` (ref `Appointment`, unique), `patient` (ref `User`), `doctor` (ref `Doctor`)
- `rating` (1–5), `comment`, `status` (`"Published" | "Reported" | "Hidden"`), `reportReason`, `moderationNote`, `moderatedBy`, `moderatedAt`
- `auditTrail`: `[{ action, by, role, note, at }]`

### `notifications` (`backend/models/Notification.js`)
- `user` (ref `User`), `type`, `title`, `message`, `link`, `isRead`, `relatedAppointment`

### `platformsettings` (`backend/models/PlatformSetting.js`)
- Singleton `key: "global"` storing `platformName`, `supportEmail`, `supportPhone`, `emergencyHelplines[]`, `supportedLanguages[]`, `allowNewRegistrations`.

---

## 3. Safe Incremental Migrations (`backend/utils/ensureDemo.js`)
1. `migrateAppointmentIndex()`: Safely replaces the legacy `{ status: "Upcoming" }` partial unique index with `unique_active_slot_idx` covering `["Pending", "Confirmed", "Upcoming"]` without dropping or modifying any appointment documents.
2. `ensureBaseMetadata()`: Backfills `isActive: true` and `approvalStatus: "Approved"` only on legacy doctor documents where those fields do not yet exist (`$exists: false`), seeds default specializations, and ensures the global `PlatformSetting` document exists.
3. `ensureDemoAccounts()`: Idempotently creates `patient@demo.com`, `doctor@demo.com`, and `admin@demo.com` when `SEED_DEMO=true` without overwriting existing records.
