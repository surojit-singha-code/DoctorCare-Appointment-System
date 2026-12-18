import DashboardShell from "./DashboardShell";

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/admin/doctors", label: "Doctor Management", icon: "stethoscope" },
  { to: "/admin/patients", label: "Patient Management", icon: "users" },
  { to: "/admin/appointments", label: "Appointment Management", icon: "calendar" },
  { to: "/admin/specializations", label: "Specialization Management", icon: "award" },
  { to: "/admin/reviews", label: "Reviews Management", icon: "star" },
  { to: "/admin/reports", label: "Reports & Analytics", icon: "trendingUp" },
  { to: "/admin/notifications", label: "Notifications", icon: "bell" },
  { to: "/admin/settings", label: "Settings", icon: "settings" },
];

export default function AdminLayout() {
  return (
    <DashboardShell
      roleTheme="admin"
      roleLabel="Admin Portal"
      navItems={NAV_ITEMS}
      notificationsPath="/admin/notifications"
      homePath="/admin/dashboard"
    />
  );
}
