import { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Icon from "../../components/Icons";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  createAdminDoctor,
  getAdminDoctors,
  removeAdminDoctor,
  setAdminDoctorApproval,
  updateAdminDoctor,
} from "../../services/adminService";
import { formatCurrency, getErrorMessage } from "../../utils/format";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  password: "",
  specialization: "",
  qualification: "MBBS",
  registrationNumber: "",
  experience: 0,
  hospital: "",
  location: "",
  consultationFee: 500,
  availableSlots: "10:00 AM, 11:00 AM, 4:00 PM",
  bio: "",
};

export default function AdminDoctors() {
  usePageTitle("Doctor Management");
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specFilter, setSpecFilter] = useState("");

  const [formModal, setFormModal] = useState(null); // null | { mode: 'add' | 'edit', doctor? }
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewDoc, setViewDoc] = useState(null);
  const [removingDoc, setRemovingDoc] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminDoctors()
      .then((d) => {
        if (active) setDoctors(d);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load doctors"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const specializations = useMemo(
    () => [...new Set(doctors.map((d) => d.specialization))].sort(),
    [doctors]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchSpec = !specFilter || d.specialization === specFilter;
      const matchSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        (d.hospital || "").toLowerCase().includes(q);
      return matchSpec && matchSearch;
    });
  }, [doctors, search, specFilter]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormModal({ mode: "add" });
  };

  const openEdit = (d) => {
    setForm({
      name: d.name || "",
      email: d.email || "",
      phone: d.phone || "",
      password: "",
      specialization: d.specialization || "",
      qualification: d.qualification || "",
      registrationNumber: d.registrationNumber || "",
      experience: d.experience ?? 0,
      hospital: d.hospital || "",
      location: d.location || "",
      consultationFee: d.consultationFee ?? 500,
      availableSlots: (d.availableSlots || []).join(", "),
      bio: d.bio || "",
    });
    setFormModal({ mode: "edit", doctor: d });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const slots = form.availableSlots
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      if (formModal.mode === "add") {
        const res = await createAdminDoctor({ ...form, availableSlots: slots });
        toast.success(res.message || "Doctor added");
      } else {
        const res = await updateAdminDoctor(formModal.doctor._id, {
          ...form,
          availableSlots: slots,
        });
        toast.success(res.message || "Doctor updated");
      }
      setFormModal(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save doctor"));
    } finally {
      setBusy(false);
    }
  };

  const handleApproval = async (d, status) => {
    try {
      await setAdminDoctorApproval(d._id, status);
      toast.success(`Doctor ${status.toLowerCase()}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update approval"));
    }
  };

  const handleToggleActive = async (d) => {
    try {
      await updateAdminDoctor(d._id, { isActive: !d.isActive });
      toast.success(`Doctor ${!d.isActive ? "activated" : "deactivated"}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    }
  };

  const handleApproveCreds = async (d) => {
    try {
      await updateAdminDoctor(d._id, { applyPendingCredentials: true });
      toast.success("Pending credential changes approved and applied");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to apply credentials"));
    }
  };

  const handleRemove = async () => {
    if (!removingDoc) return;
    setBusy(true);
    try {
      const res = await removeAdminDoctor(removingDoc._id);
      toast.success(res.message || "Doctor removed");
      setRemovingDoc(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to remove doctor"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Doctor Management</h1>
          <p className="muted">Add, edit, approve, activate/deactivate, or safely remove doctors.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <Icon name="plus" size={18} /> Add Doctor
        </button>
      </div>

      <div className="card filter-bar">
        <input
          type="search"
          placeholder="Search doctors by name, specialty, hospital..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={specFilter} onChange={(e) => setSpecFilter(e.target.value)}>
          <option value="">All Specializations</option>
          {specializations.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <StateMessage icon="stethoscope" title="No doctors found" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialization</th>
                <th>Fee</th>
                <th>Appointments</th>
                <th>Approval</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((d) => (
                <tr key={d._id}>
                  <td>
                    <strong>{d.name}</strong>
                    <br />
                    <small className="muted">{d.hospital || d.location || "—"}</small>
                    {d.pendingCredentialChanges && (
                      <div><span className="badge badge-warning">Credential Review Needed</span></div>
                    )}
                  </td>
                  <td>{d.specialization}</td>
                  <td>{formatCurrency(d.consultationFee)}</td>
                  <td>{d.appointmentCount || 0}</td>
                  <td><StatusBadge status={d.approvalStatus || "Approved"} /></td>
                  <td><StatusBadge status={d.isActive ? "Active" : "Inactive"} /></td>
                  <td>
                    <div className="table-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setViewDoc(d)}>
                        View
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(d)}>
                        Edit
                      </button>
                      {d.approvalStatus === "Pending" && (
                        <>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApproval(d, "Approved")}>
                            Approve
                          </button>
                          <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleApproval(d, "Rejected")}>
                            Reject
                          </button>
                        </>
                      )}
                      {d.pendingCredentialChanges && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleApproveCreds(d)}>
                          Approve Creds
                        </button>
                      )}
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleActive(d)}>
                        {d.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setRemovingDoc(d)}>
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(formModal)}
        title={formModal?.mode === "add" ? "Add New Doctor" : "Edit Doctor"}
        wide
        onClose={() => setFormModal(null)}
      >
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleSave}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="ad-name">Doctor Name</label>
              <input id="ad-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-spec">Specialization</label>
              <input id="ad-spec" required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            </div>
            {formModal?.mode === "add" && (
              <>
                <div className="field">
                  <label htmlFor="ad-email">Login Email (creates login account)</label>
                  <input id="ad-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="doctor@clinic.com" />
                </div>
                <div className="field">
                  <label htmlFor="ad-pw">Initial Password (default: Doctor@123)</label>
                  <input id="ad-pw" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="ad-phone">Phone</label>
              <input id="ad-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-qual">Qualification</label>
              <input id="ad-qual" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-reg">Registration Number</label>
              <input id="ad-reg" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-exp">Experience (Years)</label>
              <input id="ad-exp" type="number" min="0" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-hosp">Hospital / Clinic</label>
              <input id="ad-hosp" value={form.hospital} onChange={(e) => setForm({ ...form, hospital: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-loc">City / Location</label>
              <input id="ad-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-fee">Consultation Fee (₹)</label>
              <input id="ad-fee" type="number" min="0" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ad-slots">Available Slots (comma separated)</label>
              <input id="ad-slots" value={form.availableSlots} onChange={(e) => setForm({ ...form, availableSlots: e.target.value })} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="ad-bio">Biography</label>
            <textarea id="ad-bio" rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : formModal?.mode === "add" ? "Create Doctor" : "Save Changes"}
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(viewDoc)} title={viewDoc?.name || "Doctor Profile"} onClose={() => setViewDoc(null)}>
        {viewDoc && (
          <div className="prescription-box">
            <p><strong>Specialization:</strong> {viewDoc.specialization}</p>
            <p><strong>Qualification:</strong> {viewDoc.qualification}</p>
            <p><strong>Registration No.:</strong> {viewDoc.registrationNumber || "—"}</p>
            <p><strong>Experience:</strong> {viewDoc.experience} years</p>
            <p><strong>Hospital / Location:</strong> {viewDoc.hospital} · {viewDoc.location}</p>
            <p><strong>Consultation Fee:</strong> {formatCurrency(viewDoc.consultationFee)}</p>
            <p><strong>Slots:</strong> {(viewDoc.availableSlots || []).join(", ") || "None"}</p>
            <p><strong>Historical Appointments:</strong> {viewDoc.appointmentCount || 0}</p>
            {viewDoc.bio && <p><strong>Bio:</strong> {viewDoc.bio}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removingDoc)}
        title={`Remove ${removingDoc?.name}?`}
        text={
          removingDoc?.appointmentCount > 0
            ? `This doctor has ${removingDoc.appointmentCount} historical appointment(s). Removing will safely deactivate the account and hide them from public search while preserving all historical medical & appointment records.`
            : "This will deactivate and remove the doctor from public search listings."
        }
        confirmLabel={busy ? "Removing..." : "Confirm Remove"}
        busy={busy}
        onConfirm={handleRemove}
        onClose={() => setRemovingDoc(null)}
      />
    </div>
  );
}
