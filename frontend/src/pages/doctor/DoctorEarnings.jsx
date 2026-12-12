import { useEffect, useState } from "react";
import { BarChart } from "../../components/Charts";
import Icon from "../../components/Icons";
import { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getDoctorEarnings } from "../../services/doctorPortalService";
import { formatCurrency, getErrorMessage } from "../../utils/format";

export default function DoctorEarnings() {
  usePageTitle("Earnings & Reports");
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDoctorEarnings()
      .then(setData)
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load earnings")))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading || !data) return <Spinner />;

  const { summary, monthly, daily } = data;

  return (
    <div>
      <div className="page-title">
        <h1>Earnings & Reports</h1>
        <p className="muted">{summary.estimatedNote}</p>
      </div>

      <section className="kpi-grid">
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">Completed Consultations</p>
            <p className="kpi-value">{summary.totalCompleted}</p>
          </div>
          <span className="kpi-icon"><Icon name="check" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">Total Recorded Revenue</p>
            <p className="kpi-value">{formatCurrency(summary.totalRevenue)}</p>
          </div>
          <span className="kpi-icon"><Icon name="trendingUp" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">This Month</p>
            <p className="kpi-value">{formatCurrency(summary.monthRevenue)}</p>
          </div>
          <span className="kpi-icon"><Icon name="calendar" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">Today's Earnings</p>
            <p className="kpi-value">{formatCurrency(summary.todayRevenue)}</p>
          </div>
          <span className="kpi-icon"><Icon name="clock" size={20} /></span>
        </article>
      </section>

      <div className="dash-grid-2">
        <section className="card panel-card">
          <h2>Monthly Consultation Revenue (₹)</h2>
          <BarChart data={monthly} labelKey="month" valueKey="revenue" />
        </section>
        <section className="card panel-card">
          <h2>Daily Completed Consultations</h2>
          <BarChart data={daily} labelKey="date" valueKey="consultations" color="#0284c7" />
        </section>
      </div>
    </div>
  );
}
