import { useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Icon from "../../components/Icons";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getDoctorReviews, reportDoctorReview } from "../../services/doctorPortalService";
import { getErrorMessage } from "../../utils/format";

export default function DoctorReviews() {
  usePageTitle("Reviews & Ratings");
  const toast = useToast();
  const [data, setData] = useState({ averageRating: 4.5, totalReviews: 0, reviews: [] });
  const [loading, setLoading] = useState(true);
  const [reporting, setReporting] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getDoctorReviews()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load reviews"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const handleReport = async (reason) => {
    if (!reporting) return;
    setBusy(true);
    try {
      await reportDoctorReview(reporting._id, reason);
      toast.success("Review flagged for admin moderation");
      setReporting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to report review"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Reviews & Ratings</h1>
        <p className="muted">Patient feedback is read-only. You may flag inappropriate content for Admin review.</p>
      </div>

      <section className="kpi-grid">
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">Average Rating</p>
            <p className="kpi-value">{data.averageRating} / 5</p>
          </div>
          <span className="kpi-icon"><Icon name="star" size={20} /></span>
        </article>
        <article className="card kpi-card">
          <div>
            <p className="kpi-label">Total Reviews</p>
            <p className="kpi-value">{data.totalReviews}</p>
          </div>
          <span className="kpi-icon"><Icon name="users" size={20} /></span>
        </article>
      </section>

      {data.reviews.length === 0 ? (
        <StateMessage icon="star" title="No patient reviews yet" />
      ) : (
        <ul className="appointment-list">
          {data.reviews.map((r) => (
            <li key={r._id} className="card appointment">
              <div className="appointment-body">
                <div className="appointment-title">
                  <h3>{r.patient?.name || "Patient"}</h3>
                  <span className="badge badge-soft">
                    <Icon name="star" size={13} className="icon-star" /> {r.rating}/5
                  </span>
                  <StatusBadge status={r.status} />
                </div>
                {r.comment && <p className="muted" style={{ marginTop: "0.35rem" }}>{r.comment}</p>}
                <small className="muted">{new Date(r.createdAt).toLocaleDateString("en-IN")}</small>
              </div>
              {r.status === "Published" && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setReporting(r)}>
                  Report
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(reporting)}
        title="Report this review to Admin?"
        text="Flagged reviews are reviewed by an administrator."
        confirmLabel="Submit Report"
        requireReason
        reasonLabel="Reason for flagging"
        busy={busy}
        onConfirm={handleReport}
        onClose={() => setReporting(null)}
      />
    </div>
  );
}
