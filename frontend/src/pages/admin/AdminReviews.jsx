import { useEffect, useState } from "react";
import Icon from "../../components/Icons";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getAdminReviews, moderateAdminReview } from "../../services/adminService";
import { getErrorMessage } from "../../utils/format";

export default function AdminReviews() {
  usePageTitle("Reviews Management");
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modItem, setModItem] = useState(null);
  const [modForm, setModForm] = useState({ status: "Published", moderationNote: "" });
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminReviews()
      .then((d) => {
        if (active) setReviews(d);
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

  const handleModerate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await moderateAdminReview(modItem._id, modForm);
      toast.success("Review moderated and audit trail updated");
      setModItem(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Moderation failed"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Reviews Management</h1>
        <p className="muted">Moderate patient reviews, inspect reported feedback, and maintain an audit trail.</p>
      </div>

      {reviews.length === 0 ? (
        <StateMessage icon="star" title="No reviews submitted yet" />
      ) : (
        <ul className="appointment-list">
          {reviews.map((r) => (
            <li key={r._id} className="card appointment">
              <div className="appointment-body">
                <div className="appointment-title">
                  <h3>{r.patient?.name} → {r.doctor?.name}</h3>
                  <span className="badge badge-soft">
                    <Icon name="star" size={13} className="icon-star" /> {r.rating}/5
                  </span>
                  <StatusBadge status={r.status} />
                </div>
                {r.comment && <p style={{ marginTop: "0.3rem" }}>{r.comment}</p>}
                {r.reportReason && (
                  <p className="muted"><strong>Report Reason:</strong> {r.reportReason}</p>
                )}
                {r.moderationNote && (
                  <p className="muted"><strong>Moderation Note:</strong> {r.moderationNote}</p>
                )}
                <small className="muted">
                  Audit entries: {r.auditTrail?.length || 0} · {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </small>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setModItem(r);
                  setModForm({
                    status: r.status === "Hidden" ? "Published" : "Hidden",
                    moderationNote: r.moderationNote || "",
                  });
                }}
              >
                Moderate
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal open={Boolean(modItem)} title="Moderate Review" onClose={() => setModItem(null)}>
        {modItem && (
          <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleModerate}>
            <div className="prescription-box">
              <p><strong>Review:</strong> "{modItem.comment || "(No comment)"}" ({modItem.rating}/5)</p>
              {modItem.auditTrail?.length > 0 && (
                <div>
                  <strong>Audit Trail:</strong>
                  <ul style={{ marginTop: "0.25rem" }}>
                    {modItem.auditTrail.map((a, idx) => (
                      <li key={idx} className="muted" style={{ fontSize: "0.8rem" }}>
                        {a.action} ({a.role}) — {a.note} · {new Date(a.at).toLocaleString("en-IN")}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="field">
              <label htmlFor="mod-status">Moderation Action</label>
              <select id="mod-status" value={modForm.status} onChange={(e) => setModForm({ ...modForm, status: e.target.value })}>
                <option value="Published">Published (Visible)</option>
                <option value="Hidden">Hidden (Removed from public)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="mod-note">Audit Note</label>
              <textarea id="mod-note" rows={2} required value={modForm.moderationNote} onChange={(e) => setModForm({ ...modForm, moderationNote: e.target.value })} placeholder="Reason for moderation decision..." />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Apply Moderation"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
