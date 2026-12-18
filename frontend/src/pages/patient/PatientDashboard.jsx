import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DoctorAvatar } from "../../components/DoctorCard";
import Icon from "../../components/Icons";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { getPatientDashboard } from "../../services/patientService";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/format";

export default function PatientDashboard() {
  usePageTitle("Patient Dashboard");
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
    getPatientDashboard()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load dashboard"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  if (loading) return <Spinner label="Loading dashboard..." />;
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

  const { user, stats, nextAppointment, recentDoctors } = data;

  const kpis = [
    { label: "Total Appointments", value: stats.total, icon: "calendar" },
    { label: "Upcoming", value: stats.upcoming, icon: "clock" },
    { label: "Completed", value: stats.completed, icon: "check" },
    { label: "Cancelled", value: stats.cancelled, icon: "alert" },
  ];

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Welcome back, {user?.name?.split(" ")[0] || "Patient"}</h1>
          <p className="muted">Manage your appointments, doctors, and health records in one place.</p>
        </div>
        <Link to="/patient/doctors" className="btn btn-primary">
          <Icon name="calendar" size={18} /> Book Appointment
        </Link>
      </div>

      <section className="kpi-grid" aria-label="Appointment statistics">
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
          <div className="panel-head">
            <h2>Next Appointment</h2>
            <Link to="/patient/appointments" className="btn btn-ghost btn-sm">
              View all
            </Link>
          </div>

          {nextAppointment ? (
            <div className="prescription-box">
              <div className="appointment-title">
                <h3>{nextAppointment.doctor?.name}</h3>
                <StatusBadge status={nextAppointment.status} />
              </div>
              <p className="doctor-specialty">{nextAppointment.doctor?.specialization}</p>
              <ul className="meta-list">
                <li>
                  <Icon name="calendar" size={16} /> {formatDate(nextAppointment.date)} at {nextAppointment.time}
                </li>
                {nextAppointment.doctor?.hospital && (
                  <li>
                    <Icon name="hospital" size={16} /> {nextAppointment.doctor.hospital}
                  </li>
                )}
                <li>
                  <Icon name="shield" size={16} /> Fee: {formatCurrency(nextAppointment.consultationFee || nextAppointment.doctor?.consultationFee)}
                </li>
              </ul>
              {nextAppointment.reason && (
                <p className="muted">
                  <strong>Reason:</strong> {nextAppointment.reason}
                </p>
              )}
              <div>
                <Link to="/patient/appointments" className="btn btn-outline btn-sm">
                  Manage Appointment
                </Link>
              </div>
            </div>
          ) : (
            <StateMessage
              icon="calendar"
              title="No upcoming appointments"
              text="Find a specialist and book your next consultation."
              action={
                <Link to="/patient/doctors" className="btn btn-primary btn-sm">
                  Find Doctors
                </Link>
              }
            />
          )}
        </section>

        <section className="card panel-card">
          <div className="panel-head">
            <h2>Profile Summary</h2>
            <Link to="/patient/profile" className="btn btn-outline btn-sm">
              <Icon name="edit" size={15} /> Edit Profile
            </Link>
          </div>
          <ul className="meta-list meta-list-lg">
            <li>
              <Icon name="user" size={18} />
              <span>
                <small>Full Name</small>
                {user?.name}
              </span>
            </li>
            <li>
              <Icon name="phone" size={18} />
              <span>
                <small>Phone</small>
                {user?.phone || "Not set"}
              </span>
            </li>
            <li>
              <Icon name="shield" size={18} />
              <span>
                <small>Blood Group & Age</small>
                {user?.profile?.bloodGroup || "Not set"} ·{" "}
                {user?.profile?.age ? `${user.profile.age} yrs` : "Age not set"}
              </span>
            </li>
            <li>
              <Icon name="pin" size={18} />
              <span>
                <small>Address</small>
                {user?.profile?.address || "Not set"}
              </span>
            </li>
          </ul>
        </section>
      </div>

      <section className="card panel-card">
        <div className="panel-head">
          <h2>Recently Booked Doctors</h2>
          <Link to="/patient/doctors" className="btn btn-ghost btn-sm">
            Browse all doctors
          </Link>
        </div>

        {recentDoctors.length === 0 ? (
          <p className="muted">You haven't booked any doctors yet.</p>
        ) : (
          <div className="doctor-grid">
            {recentDoctors.map((doc) => (
              <article key={doc._id} className="card doctor-card">
                <header className="doctor-card-head">
                  <DoctorAvatar doctor={doc} />
                  <div>
                    <h3>{doc.name}</h3>
                    <p className="doctor-specialty">{doc.specialization}</p>
                    <small className="muted">{doc.hospital}</small>
                  </div>
                </header>
                <div className="card-actions">
                  <Link to={`/patient/doctors/${doc._id}`} className="btn btn-outline btn-sm">
                    View Profile
                  </Link>
                  <Link to={`/patient/book/${doc._id}`} className="btn btn-primary btn-sm">
                    Book Again
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
