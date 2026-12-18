import { useEffect, useState } from "react";
import { BarChart } from "../../components/Charts";
import Icon from "../../components/Icons";
import { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { downloadAdminReportCSV, getAdminReports } from "../../services/adminService";
import { getErrorMessage } from "../../utils/format";

export default function AdminReports() {
  usePageTitle("Reports & Analytics");
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminReports()
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load reports")))
      .finally(() => setLoading(false));
  }, [toast]);

  const exportCsv = async (type) => {
    try {
      const blob = await downloadAdminReportCSV(type);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `doctorcare-${type}-report.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${type} CSV`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to export CSV"));
    }
  };

  if (loading || !data) return <Spinner />;

  const { summary, monthly, mostBookedDoctors, popularSpecializations } = data;

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Reports & Analytics</h1>
          <p className="muted">Platform appointment, doctor, specialization, and cancellation insights.</p>
        </div>
        <div className="table-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => exportCsv("appointments")}>
            <Icon name="download" size={16} /> Appointments CSV
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => exportCsv("doctors")}>
            <Icon name="download" size={16} /> Doctors CSV
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => exportCsv("patients")}>
            <Icon name="download" size={16} /> Patients CSV
          </button>
        </div>
      </div>

      <section className="kpi-grid">
        <article className="card kpi-card">
          <div><p className="kpi-label">Total Appointments</p><p className="kpi-value">{summary.totalAppointments}</p></div>
          <span className="kpi-icon"><Icon name="calendar" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div><p className="kpi-label">Completed</p><p className="kpi-value">{summary.completedAppointments}</p></div>
          <span className="kpi-icon"><Icon name="check" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div><p className="kpi-label">Cancelled / Rejected</p><p className="kpi-value">{summary.cancelledAppointments} ({summary.cancellationRate}%)</p></div>
          <span className="kpi-icon"><Icon name="alert" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div><p className="kpi-label">Patients / Doctors</p><p className="kpi-value">{summary.totalPatients} / {summary.totalDoctors}</p></div>
          <span className="kpi-icon"><Icon name="users" size={20} /></span>
        </article>
      </section>

      <div className="dash-grid-2">
        <section className="card panel-card">
          <h2>Monthly Appointments</h2>
          <BarChart data={monthly} labelKey="month" valueKey="total" />
        </section>

        <section className="card panel-card">
          <h2>Popular Specializations</h2>
          <BarChart data={popularSpecializations} labelKey="specialization" valueKey="count" color="#059669" />
        </section>
      </div>

      <section className="card panel-card">
        <h2>Most Booked Doctors</h2>
        <div className="table-wrap" style={{ marginTop: "0.75rem" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialization</th>
                <th>Total Bookings</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {mostBookedDoctors.map((d) => (
                <tr key={d.doctorId}>
                  <td><strong>{d.name}</strong></td>
                  <td>{d.specialization}</td>
                  <td>{d.bookings}</td>
                  <td>{d.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
