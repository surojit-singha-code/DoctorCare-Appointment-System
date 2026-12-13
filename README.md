# Doctor Care Appointment System

A modern, role-isolated full-stack healthcare appointment booking and clinic management platform (**Doctor Care**). Built with **React + Vite** on the frontend and **Express + MongoDB** on the backend, featuring separate **Patient**, **Doctor**, and **Admin** portals, real-time slot availability, digital prescriptions, medical records, reviews, notifications, and analytics.

- **Live Deployment:** https://doctor-care-appointment-system.vercel.app/
- **GitHub Repository:** https://github.com/surojit-singha-code/DoctorCare-Appointment-System

---

## Key Features

### Public & Authentication
- Public landing page, verified doctor discovery, doctor profile previews, About page, and national Emergency helplines (`112`, `108`, `102`, `1098`, `14416`)
- JWT authentication with `bcryptjs` password hashing and database-backed active-account verification
- Role-based routing and strict backend RBAC (`user` / `doctor` / `admin`)
- Multi-language UI support: **English**, **বাংলা (Bengali)**, **हिन्दी (Hindi)**, and **मराठी (Marathi)**

### Patient Portal (`/patient/*`)
- **Dashboard:** Appointment summary KPIs, next scheduled visit, profile overview, and recently booked doctors
- **Find Doctors:** Search by name/hospital/city and filter by specialization, minimum experience, consultation fee, and available working day; sort by rating, experience, or fee
- **Doctor Profile & Booking:** View qualifications, biography, languages, working days, and patient reviews; real-time slot availability with double-booking (`409`), holiday, blocked-slot, and past-date protection
- **My Appointments:** Track All / Upcoming / Completed / Cancelled visits; view details, cancel, reschedule, view digital prescriptions, and submit ratings & reviews
- **Medical Records & Profile:** Upload and manage personal medical documents, review consultation history, edit profile details, upload profile photo, and update password

### Doctor Portal (`/doctor/*`)
- **Clinical Dashboard:** Today's schedule, pending/upcoming/completed/cancelled KPIs, status distribution chart, and recorded consultation earnings
- **Appointment Workflow:** Accept or reject pending requests, mark consultations completed, cancel or reschedule with reasons, and add diagnosis & clinical remarks
- **My Patients & Prescriptions:** Authorized patient directory with visit history; create structured prescriptions (medicines, dosage, frequency, duration, advice, follow-up date)
- **Availability & Schedule:** Configure working days, working hours, slot duration, break windows, holidays, and slot blocks with conflict detection against active bookings
- **Reviews, Earnings & Settings:** View patient feedback (and report reviews for moderation), track daily/monthly revenue charts, and manage account preferences

### Admin Portal (`/admin/*`)
- **Analytics Dashboard:** Real-time KPIs and visual charts (monthly bookings, appointment status distribution, patient growth, and doctor growth)
- **Doctor Management:** Add doctors with login credentials, edit profiles, approve/reject registrations, verify pending credential updates, toggle active status, and safely soft-remove doctors while preserving historical records
- **Patient & Appointment Management:** View patient summaries, activate/deactivate accounts, search/filter appointments, and cancel appointments with audit reasons
- **Specializations, Reviews & Reports:** Manage medical specializations safely, moderate reviews with an audit trail, export CSV reports (`appointments`, `doctors`, `patients`), and configure platform settings

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router DOM 7, Axios, Custom SVG Charts, CSS Design System |
| **Backend** | Node.js, Express 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `dotenv`, `cors` |
| **Database** | MongoDB (local or MongoDB Atlas) |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) |

---

## Project Structure

```text
DoctorCare-Appointment-System/
├── backend/
│   ├── config/          # MongoDB connection (db.js)
│   ├── constants/       # Centralized branding constants (brand.js)
│   ├── controllers/     # Auth, Doctor, Appointment, Patient, Doctor Portal, Admin logic
│   ├── middleware/      # JWT verification (protect) and role guards (roleMiddleware)
│   ├── models/          # User, Doctor, Appointment, Prescription, MedicalRecord, Review,
│   │                    # Specialization, Notification, PlatformSetting
│   ├── routes/          # Express route definitions (/api/*)
│   ├── scripts/         # Sample doctor seed script (seedDoctors.js)
│   ├── utils/           # Slot scheduling, notifications, transactions, bootstrap/demo seeding
│   ├── .env.example
│   └── server.js        # Express app entry point
└── frontend/
    ├── public/          # Favicon SVG
    ├── src/
    │   ├── components/  # Role layouts, DashboardShell, Navbar, Footer, Charts, Modal, ConfirmDialog
    │   ├── constants/   # Brand config, specialties, steps
    │   ├── context/     # AuthProvider, LanguageProvider, ToastProvider
    │   ├── hooks/       # Custom hooks (useAuth, useLanguage, usePageTitle, useToast, data hooks)
    │   ├── i18n/        # Translations (en, bn, hi, mr)
    │   ├── pages/       # Public, Patient (/patient/*), Doctor (/doctor/*), Admin (/admin/*) pages
    │   ├── services/    # Axios API client and endpoint wrappers
    │   ├── styles/      # base.css, components.css, pages.css, dashboard.css
    │   └── utils/       # Date/currency formatting and validation helpers
    ├── .env.example
    └── vercel.json      # SPA rewrite rules for Vercel
```

---

## Local Installation & Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally or a MongoDB Atlas connection URI

### 1. Clone the Repository

```bash
git clone https://github.com/surojit-singha-code/DoctorCare-Appointment-System.git
cd DoctorCare-Appointment-System
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Optional: inserts 4 sample doctors
npm run dev    # Starts API on http://localhost:5000
```

**`backend/.env` Variables:**

| Variable | Description | Example |
| --- | --- | --- |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/doctorcare` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `replace-with-a-long-random-string` |
| `PORT` | Backend server port | `5000` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `SEED_DEMO` | Auto-seed demo accounts & metadata on boot | `true` |

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

**`frontend/.env` Variables:**

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL for backend REST API | `http://localhost:5000/api` |

---

## Demo Login Credentials

When `SEED_DEMO=true` is enabled on the backend, the following real database accounts are automatically available on the login page:

| Role | Email | Password | Dashboard Route |
| --- | --- | --- | --- |
| **Patient** | `patient@demo.com` | `Patient@123` | `/patient/dashboard` |
| **Doctor** | `doctor@demo.com` | `Doctor@123` | `/doctor/dashboard` |
| **Admin** | `admin@demo.com` | `Admin@123` | `/admin/dashboard` |

---

## API Overview

| Group | Base Path | Access |
| --- | --- | --- |
| Health & Public Info | `/`, `/api/public/info` | Public |
| Authentication | `/api/auth/*` | Public / Authenticated |
| Doctor Discovery & Slots | `/api/doctors/*` | Public (Admin for `POST /`) |
| Appointments | `/api/appointments/*` | Patient (`user`) / Authorized |
| Patient Portal | `/api/patient/*` | Patient (`user`) |
| Doctor Portal | `/api/doctor/*` | Doctor (`doctor`) |
| Admin Portal | `/api/admin/*` | Admin (`admin`) |
| Notifications | `/api/notifications/*` | Authenticated |

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
