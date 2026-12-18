import { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  getAdminPatientDetail,
  getAdminPatients,
  toggleAdminPatientStatus,
} from "../../services/adminService";
import { formatDate, getErrorMessage } from "../../utils/format";

export default function AdminPatients() {
  usePageTitle("Patient Management");
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminPatients()
      .then((d) => {
        if (active) setPatients(d);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load patients"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
    );
  }, [patients, search]);

  const openDetail = async (id) => {
    try {
      setDetail(await getAdminPatientDetail(id));
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load patient details"));
    }
  };

  const handleToggle = async () => {
    if (!toggling) return;
    setBusy(true);
    try {
      const res = await toggleAdminPatientStatus(toggling._id, !toggling.isActive);
      toast.success(res.message);
      setToggling(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update patient status"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Patient Management</h1>
        <p className="muted">View registered patients, appointment activity, and account status.</p>
      </div>

      <div className="card filter-bar">
        <input
          type="search"
          placeholder="Search patients by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {visible.length === 0 ? (
        <StateMessage icon="users" title="No patients found" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Contact</th>
                <th>Registered</th>
                <th>Appointments</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{p.email}<br /><small className="muted">{p.phone}</small></td>
                  <td>{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>{p.appointmentStats?.total || 0} ({p.appointmentStats?.completed || 0} completed)</td>
                  <td><StatusBadge status={p.isActive !== false ? "Active" : "Inactive"} /></td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openDetail(p._id)}>
                        View Profile
                      </button>
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setToggling(p)}>
                        {p.isActive !== false ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(detail)} title={detail?.patient?.name || "Patient Summary"} wide onClose={() => setDetail(null)}>
        {detail && (
          <div className="form-stack" style={{ marginTop: 0 }}>
            <div className="prescription-box">
              <p><strong>Email:</strong> {detail.patient.email} · <strong>Phone:</strong> {detail.patient.phone}</p>
              <p><strong>Language:</strong> {detail.patient.language} · <strong>Registered:</strong> {new Date(detail.patient.createdAt).toLocaleDateString("en-IN")}</p>
            </div>
            <h3>Appointment History ({detail.appointments.length})</h3>
            {detail.appointments.length === 0 ? (
              <p className="muted">No appointments recorded.</p>
            ) : (
              <ul className="appointment-list">
                {detail.appointments.map((a) => (
                  <li key={a._id} className="prescription-box">
                    <div className="appointment-title">
                      <strong>{a.doctor?.name} ({a.doctor?.specialization})</strong>
                      <StatusBadge status={a.status} />
                    </div>
                    <small className="muted">{formatDate(a.date)} at {a.time}</small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggling)}
        title={`${toggling?.isActive !== false ? "Deactivate" : "Activate"} ${toggling?.name}?`}
        text={
          toggling?.isActive !== false
            ? "Deactivated patients cannot log in or book new appointments."
            : "Reactivating restores patient login and booking access."
        }
        confirmLabel={toggling?.isActive !== false ? "Deactivate" : "Activate"}
        tone={toggling?.isActive !== false ? "danger" : "primary"}
        busy={busy}
        onConfirm={handleToggle}
        onClose={() => setToggling(null)}
      />
    </div>
  );
}
