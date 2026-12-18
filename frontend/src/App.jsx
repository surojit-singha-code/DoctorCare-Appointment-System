import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import AdminLayout from "./components/AdminLayout";
import DoctorLayout from "./components/DoctorLayout";
import Layout from "./components/Layout";
import PatientLayout from "./components/PatientLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import { Spinner } from "./components/StateMessage";
import { AuthProvider } from "./context/AuthProvider";
import { LanguageProvider } from "./context/LanguageProvider";
import { ToastProvider } from "./context/ToastProvider";

import Home from "./pages/Home";

const Doctors = lazy(() => import("./pages/Doctors"));
const DoctorProfile = lazy(() => import("./pages/DoctorProfile"));
const Appointment = lazy(() => import("./pages/Appointment"));
const MyAppointments = lazy(() => import("./pages/MyAppointments"));
const Profile = lazy(() => import("./pages/Profile"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const About = lazy(() => import("./pages/About"));
const Emergency = lazy(() => import("./pages/Emergency"));
const NotFound = lazy(() => import("./pages/NotFound"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));

// Patient Portal
const PatientDashboard = lazy(() => import("./pages/patient/PatientDashboard"));
const MedicalRecords = lazy(() => import("./pages/patient/MedicalRecords"));

// Doctor Portal
const DoctorDashboard = lazy(() => import("./pages/doctor/DoctorDashboard"));
const DoctorMyProfile = lazy(() => import("./pages/doctor/DoctorMyProfile"));
const DoctorAppointments = lazy(() => import("./pages/doctor/DoctorAppointments"));
const DoctorPatients = lazy(() => import("./pages/doctor/DoctorPatients"));
const DoctorAvailability = lazy(() => import("./pages/doctor/DoctorAvailability"));
const DoctorPrescriptions = lazy(() => import("./pages/doctor/DoctorPrescriptions"));
const DoctorReviews = lazy(() => import("./pages/doctor/DoctorReviews"));
const DoctorEarnings = lazy(() => import("./pages/doctor/DoctorEarnings"));
const DoctorSettings = lazy(() => import("./pages/doctor/DoctorSettings"));

// Admin Portal
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminDoctors = lazy(() => import("./pages/admin/AdminDoctors"));
const AdminPatients = lazy(() => import("./pages/admin/AdminPatients"));
const AdminAppointments = lazy(() => import("./pages/admin/AdminAppointments"));
const AdminSpecializations = lazy(() => import("./pages/admin/AdminSpecializations"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<Spinner />}>
              <Routes>
                {/* Public Guest Routes (redirects logged-in users to their role portal) */}
                <Route element={<PublicRoute />}>
                  <Route element={<Layout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/doctors" element={<Doctors />} />
                    <Route path="/doctor/:id" element={<DoctorProfile />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/emergency" element={<Emergency />} />
                  </Route>
                </Route>

                {/* Patient Portal */}
                <Route element={<ProtectedRoute role="user" />}>
                  <Route element={<PatientLayout />}>
                    <Route path="/patient/dashboard" element={<PatientDashboard />} />
                    <Route path="/patient/doctors" element={<Doctors />} />
                    <Route path="/patient/doctors/:id" element={<DoctorProfile />} />
                    <Route path="/patient/book/:doctorId" element={<Appointment />} />
                    <Route path="/patient/appointments" element={<MyAppointments />} />
                    <Route path="/patient/records" element={<MedicalRecords />} />
                    <Route path="/patient/profile" element={<Profile />} />
                    <Route path="/patient/notifications" element={<NotificationsPage />} />
                    <Route path="/patient/about" element={<About />} />
                    <Route path="/patient/emergency" element={<Emergency />} />
                    {/* Legacy patient aliases */}
                    <Route path="/appointment/:doctorId" element={<Appointment />} />
                    <Route path="/appointments" element={<MyAppointments />} />
                    <Route path="/profile" element={<Profile />} />
                  </Route>
                </Route>

                {/* Doctor Portal */}
                <Route element={<ProtectedRoute role="doctor" />}>
                  <Route element={<DoctorLayout />}>
                    <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                    <Route path="/doctor/profile" element={<DoctorMyProfile />} />
                    <Route path="/doctor/appointments" element={<DoctorAppointments />} />
                    <Route path="/doctor/patients" element={<DoctorPatients />} />
                    <Route path="/doctor/availability" element={<DoctorAvailability />} />
                    <Route path="/doctor/prescriptions" element={<DoctorPrescriptions />} />
                    <Route path="/doctor/reviews" element={<DoctorReviews />} />
                    <Route path="/doctor/earnings" element={<DoctorEarnings />} />
                    <Route path="/doctor/notifications" element={<NotificationsPage />} />
                    <Route path="/doctor/settings" element={<DoctorSettings />} />
                    <Route path="/doctor/about" element={<About />} />
                  </Route>
                </Route>

                {/* Admin Portal */}
                <Route element={<ProtectedRoute role="admin" />}>
                  <Route element={<AdminLayout />}>
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/doctors" element={<AdminDoctors />} />
                    <Route path="/admin/patients" element={<AdminPatients />} />
                    <Route path="/admin/appointments" element={<AdminAppointments />} />
                    <Route path="/admin/specializations" element={<AdminSpecializations />} />
                    <Route path="/admin/reviews" element={<AdminReviews />} />
                    <Route path="/admin/reports" element={<AdminReports />} />
                    <Route path="/admin/notifications" element={<NotificationsPage />} />
                    <Route path="/admin/settings" element={<AdminSettings />} />
                  </Route>
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
