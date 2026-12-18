import DashboardShell from "./DashboardShell";

const NAV_ITEMS = [
  { to: "/doctor/dashboard", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/doctor/profile", label: "My Profile", icon: "user" },
  { to: "/doctor/appointments", label: "My Appointments", icon: "calendar" },
  { to: "/doctor/patients", label: "My Patients", icon: "users" },
  { to: "/doctor/availability", label: "Availability & Schedule", icon: "clock" },
  { to: "/doctor/prescriptions", label: "Prescriptions", icon: "fileText" },
  { to: "/doctor/reviews", label: "Reviews & Ratings", icon: "star" },
  { to: "/doctor/earnings", label: "Earnings & Reports", icon: "trendingUp" },
  { to: "/doctor/notifications", label: "Notifications", icon: "bell" },
  { to: "/doctor/settings", label: "Settings", icon: "settings" },
  { to: "/doctor/about", label: "About Doctor Care", icon: "info" },
];

export default function DoctorLayout() {
  return (
    <DashboardShell
      roleTheme="doctor"
      roleLabel="Doctor Portal"
      navItems={NAV_ITEMS}
      notificationsPath="/doctor/notifications"
      homePath="/doctor/dashboard"
    />
  );
}
