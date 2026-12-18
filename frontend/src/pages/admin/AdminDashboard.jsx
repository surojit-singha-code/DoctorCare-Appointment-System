import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, DonutChart } from "../../components/Charts";
import Icon from "../../components/Icons";
import StateMessage, { Spinner } from "../../components/StateMessage";
import { BRAND } from "../../constants/brand";
import { usePageTitle } from "../../hooks/usePageTitle";
import { getAdminOverview } from "../../services/adminService";
import { getErrorMessage } from "../../utils/format";

export default function AdminDashboard() {
  usePageTitle("Admin Dashboard");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setError("");
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminOverview()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load admin overview"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  if (loading) return <Spinner label="Loading platform analytics..." />;
  if (error || !data) {
    return (
      <StateMessage
        icon="alert"
        tone="error"
        title="Could not load admin dashboard"
        text={error}
        action={
          <button type="button" className="btn btn-primary" onClick={load}>
            Try again
          </button>
        }
      />
    );
  }

  const { stats, charts } = data;
  const kpis = [
    { label: "Total Patients", value: stats.totalPatients, icon: "users" },
    { label: "Total Doctors", value: stats.totalDoctors, icon: "stethoscope" },
    { label: "Active Doctors", value: stats.activeDoctors, icon: "check" },
    { label: "Pending Approvals", value: stats.pendingApprovals, icon: "clock" },
    { label: "Total Appointments", value: stats.totalAppointments, icon: "calendar" },
    { label: "Today's Appointments", value: stats.todayAppointments, icon: "calendar" },
    { label: "Pending Appointments", value: stats.pendingAppointments, icon: "clock" },
    { label: "Upcoming", value: stats.upcomingAppointments, icon: "trendingUp" },
    { label: "Completed", value: stats.completedAppointments, icon: "check" },
    { label: "Cancelled", value: stats.cancelledAppointments, icon: "alert" },
  ];

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="muted">{BRAND.appName} — System Overview & Real-Time Metrics</p>
        </div>
        <div className="table-actions">
          <Link to="/admin/doctors" className="btn btn-primary btn-sm">
            Manage Doctors
          </Link>
          <Link to="/admin/reports" className="btn btn-outline btn-sm">
            View Reports
          </Link>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Platform statistics">
        {kpis.map((k) => (
          <article key={k.label} className="card kpi-card">
            <div>
              <p className="kpi-label">{k.label}</p>
              <p className="kpi-value">{k.value}</p>
            </div>
            <span className="kpi-icon">
              <Icon name={k.icon} size={20} />
            </span>
          </article>
        ))}
      </section>

      <div className="dash-grid-2">
        <section className="card panel-card">
          <h2>Monthly Bookings</h2>
          <BarChart data={charts.monthlyBookings} labelKey="month" valueKey="count" />
        </section>

        <section className="card panel-card">
          <h2>Appointment Status Distribution</h2>
          <DonutChart data={charts.statusDistribution} />
        </section>

        <section className="card panel-card">
          <h2>Patient Growth (Monthly)</h2>
          <BarChart data={charts.patientGrowth} labelKey="month" valueKey="count" color="#0284c7" />
        </section>

        <section className="card panel-card">
          <h2>Doctor Growth (Monthly)</h2>
          <BarChart data={charts.doctorGrowth} labelKey="month" valueKey="count" color="#059669" />
        </section>
      </div>
    </div>
  );
}
