# Doctor Care Appointment System

A full-stack healthcare appointment management platform (**Doctor Care**) with completely isolated **Patient**, **Doctor**, and **Admin** portals, real-time slot availability, digital prescriptions, medical records, reviews, and analytics.

**Repository:** https://github.com/surojit-singha-code/DoctorCare-Appointment-System

## Technology Stack

- **Frontend:** React 19, Vite 8, React Router 7, Axios, Custom SVG Charts, Multi-language i18n (`en`, `bn`, `hi`, `mr`)
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB

## Role-Based Portals

1. **Patient Portal (`/patient/*`):** Dashboard, Find Doctors (search, specialization, experience, fee, availability, rating sort), Doctor Profile, Appointment Booking (double-booking & past-date protection), My Appointments (cancel, reschedule, view Rx, rate doctor), Medical Records (prescriptions & document upload), My Profile, Notifications, About & Emergency.
2. **Doctor Portal (`/doctor/*`):** Dedicated clinical sidebar & dashboard, My Profile (with admin verification for sensitive credentials), My Appointments (Accept, Reject, Complete, Cancel, Reschedule, Remarks), My Patients, Availability & Schedule (working days/hours, breaks, slot duration, holidays, block slots with conflict checks), Prescriptions, Reviews & Ratings, Earnings & Reports, Notifications, Settings.
3. **Admin Portal (`/admin/*`):** System Dashboard with real-time KPIs & charts, Doctor Management (Add with login, Edit, Approve/Reject, Activate/Deactivate, Safe Soft-Remove preserving history), Patient Management, Appointment Management, Specialization Management, Reviews Moderation (with audit trail), Reports & CSV Export, Notifications, Platform Settings.

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/surojit-singha-code/DoctorCare-Appointment-System.git
cd DoctorCare-Appointment-System
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env      # Configure MONGO_URI, JWT_SECRET, PORT=5000, CLIENT_URL=http://localhost:5173, SEED_DEMO=true
npm install
npm run seed              # Optional: seeds 4 sample doctors
npm run dev               # Runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # Runs on http://localhost:5173
```

## Demo Credentials (when `SEED_DEMO=true`)

| Role | Email | Password | Portal |
| --- | --- | --- | --- |
| Patient | `patient@demo.com` | `Patient@123` | `/patient/dashboard` |
| Doctor | `doctor@demo.com` | `Doctor@123` | `/doctor/dashboard` |
| Admin | `admin@demo.com` | `Admin@123` | `/admin/dashboard` |

## Documentation

- [PROJECT_AUDIT.md](PROJECT_AUDIT.md) — Initial codebase audit and identified gaps
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) — Architecture, database, and UI plan
- [FEATURE_CHECKLIST.md](FEATURE_CHECKLIST.md) — Implementation and testing status matrix
- [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md) — Collections, relationships, constraints, and migrations
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — Complete REST API reference
- [REBRANDING_REPORT.md](REBRANDING_REPORT.md) — Branding standardization summary
