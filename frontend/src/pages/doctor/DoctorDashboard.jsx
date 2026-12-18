import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DonutChart } from "../../components/Charts";
import { DoctorAvatar } from "../../components/DoctorCard";
import Icon from "../../components/Icons";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { getDoctorDashboard } from "../../services/doctorPortalService";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/format";

export default function DoctorDashboard() {
  usePageTitle("Doctor Dashboard");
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
    getDoctorDashboard()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load doctor dashboard"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  if (loading) return <Spinner label="Loading clinical dashboard..." />;
  if (error || !data) {
    return (
      <StateMessage
        icon="alert"
        tone="error"
        title="Could not load dashboard"
        text={error}
        action={
          <button type="button" className="btn btn-primary" onClick={load}>
            Try again
          </button>
        }
      />
    );
  }

  const { doctor, stats, todayAppointments, recentAppointments } = data;
  const kpis = [
    { label: "Today's Appointments", value: stats.today, icon: "calendar" },
    { label: "Pending Requests", value: stats.pending, icon: "clock" },
    { label: "Upcoming", value: stats.upcoming, icon: "stethoscope" },
    { label: "Completed", value: stats.completed, icon: "check" },
    { label: "Cancelled", value: stats.cancelled, icon: "alert" },
    { label: "Total Appointments", value: stats.total, icon: "users" },
    { label: "Today's Earnings", value: formatCurrency(stats.todayEarnings), sub: "Recorded completed", icon: "trendingUp" },
  ];

  const statusChart = [
    { label: "Pending", count: stats.pending },
    { label: "Upcoming", count: stats.upcoming },
    { label: "Completed", count: stats.completed },
    { label: "Cancelled", count: stats.cancelled },
  ];

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Welcome, {doctor.name}</h1>
          <p className="muted">
            {doctor.specialization} · {doctor.hospital || "Doctor Portal"} ·{" "}
            <StatusBadge status={doctor.approvalStatus} />
          </p>
        </div>
        <Link to="/doctor/appointments" className="btn btn-primary">
          <Icon name="calendar" size={18} /> Manage Appointments
        </Link>
      </div>

      <section className="kpi-grid" aria-label="Doctor statistics">
        {kpis.map((k) => (
          <article key={k.label} className="card kpi-card">
            <div>
              <p className="kpi-label">{k.label}</p>
              <p className="kpi-value">{k.value}</p>
              {k.sub && <p className="kpi-sub">{k.sub}</p>}
            </div>
            <span className="kpi-icon">
              <Icon name={k.icon} size={20} />
            </span>
          </article>
        ))}
      </section>

      <div className="dash-grid-2">
        <section className="card panel-card">
          <div className="panel-head">
            <h2>Doctor Profile Summary</h2>
            <Link to="/doctor/profile" className="btn btn-outline btn-sm">
              Edit Profile
            </Link>
          </div>
          <div className="profile-head">
            <DoctorAvatar doctor={doctor} />
            <div>
              <h3>{doctor.name}</h3>
              <p className="doctor-specialty">{doctor.specialization}</p>
              <p className="muted">{doctor.qualification} · {doctor.experience} yrs exp.</p>
            </div>
          </div>
          <dl className="stat-tiles">
            <div>
              <dt>Consultation Fee</dt>
              <dd>{formatCurrency(doctor.consultationFee)}</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>{doctor.rating} ({doctor.totalReviews || 0})</dd>
            </div>
            <div>
              <dt>Active Slots</dt>
              <dd>{doctor.availableSlots?.length || 0}</dd>
            </div>
          </dl>
        </section>

        <section className="card panel-card">
          <div className="panel-head">
            <h2>Appointment Statistics</h2>
            <Link to="/doctor/earnings" className="btn btn-ghost btn-sm">
              Earnings Report
            </Link>
          </div>
          <DonutChart data={statusChart} />
        </section>
      </div>

      <section className="card panel-card">
        <div className="panel-head">
          <h2>{todayAppointments.length > 0 ? "Today's Appointments" : "Recent Patient Appointments"}</h2>
          <Link to="/doctor/appointments" className="btn btn-ghost btn-sm">
            View all
          </Link>
        </div>

        {(todayAppointments.length > 0 ? todayAppointments : recentAppointments).length === 0 ? (
          <StateMessage icon="calendar" title="No appointments yet" text="New patient bookings will appear here." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(todayAppointments.length > 0 ? todayAppointments : recentAppointments).map((a) => (
                  <tr key={a._id}>
                    <td><strong>{a.patient?.name}</strong></td>
                    <td>{formatDate(a.date)}</td>
                    <td>{a.time}</td>
                    <td>{a.reason || "—"}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
