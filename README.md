# Doctor Care Appointment System

Find verified doctors and book appointments online with **Doctor Care** (`Doctor Care Appointment System`). Built with a React + Vite frontend and an Express + MongoDB backend.
The interface is available in English, বাংলা, हिन्दी and मराठी.

**Repository:** https://github.com/surojit-singha-code/DoctorCare-Appointment-System

## Features

- Browse and search doctors, filter by specialty, view full profiles
- Register / log in (JWT), protected booking and appointment pages
- Book a date and time slot (already-booked slots are disabled and double booking is blocked by the API)
- View and cancel your appointments
- Doctor and Admin dashboards for schedule management, approvals, and overview
- Emergency page with national helpline numbers (112, 108, 102, 1098, 14416)

## Project structure

```text
backend/
  server.js            App entry (CORS, routes, 404)
  config/db.js         MongoDB connection
  constants/brand.js   Centralized branding constants
  controllers/         auth, doctor, appointment logic
  middleware/          JWT auth, role guards
  models/              User, Doctor, Appointment, and clinical metadata
  routes/              API route definitions
  scripts/seedDoctors.js
  utils/generateToken.js

frontend/src/
  components/          Navbar, Footer, DoctorCard, FormField, dialogs, state blocks
  pages/               One file per route
  context/ + hooks/    Auth, language, and page title providers/hooks
  services/            Axios API layer
  i18n/                Translation files (en, bn, hi, mr)
  styles/              base.css (tokens), components.css, pages.css
  utils/, constants/   Helpers, brand config, and shared static data
```

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/surojit-singha-code/DoctorCare-Appointment-System.git
cd DoctorCare-Appointment-System
```

### 2. Backend

```bash
cd backend
cp .env.example .env      # set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed              # optional: adds sample doctors
npm run dev               # http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # optional, defaults to http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

## Demo credentials (when `SEED_DEMO=true`)

| Role | Email | Password |
| --- | --- | --- |
| Patient | `patient@demo.com` | `Patient@123` |
| Doctor | `doctor@demo.com` | `Doctor@123` |
| Admin | `admin@demo.com` | `Admin@123` |

## API overview

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/doctors`, `/api/doctors/:id` | Public |
| POST | `/api/doctors` | Admin |
| POST | `/api/appointments` | Logged in (Patient) |
| GET | `/api/appointments/my` | Logged in |
| GET | `/api/appointments/booked-slots?doctorId=&date=` | Logged in |
| PUT | `/api/appointments/:id/cancel` | Logged in (own appointments) |

To create an admin, set `role` to `admin` for a user document in MongoDB.
