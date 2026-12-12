import DashboardShell from "./DashboardShell";

const NAV_ITEMS = [
  { to: "/patient/dashboard", label: "Dashboard", icon: "dashboard", end: true },
  { to: "/patient/doctors", label: "Find Doctors", icon: "search" },
  { to: "/patient/appointments", label: "My Appointments", icon: "calendar" },
  { to: "/patient/records", label: "Medical Records", icon: "fileText" },
  { to: "/patient/profile", label: "My Profile", icon: "user" },
  { to: "/patient/notifications", label: "Notifications", icon: "bell" },
  { to: "/patient/about", label: "About Doctor Care", icon: "info" },
  { to: "/patient/emergency", label: "Emergency Help", icon: "siren" },
];

export default function PatientLayout() {
  return (
    <DashboardShell
      roleTheme="patient"
      roleLabel="Patient Portal"
      navItems={NAV_ITEMS}
      notificationsPath="/patient/notifications"
      homePath="/patient/dashboard"
    />
  );
}
