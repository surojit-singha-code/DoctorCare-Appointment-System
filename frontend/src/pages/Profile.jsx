import { useEffect, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import Icon from "../components/Icons";
import StateMessage, { Spinner } from "../components/StateMessage";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import { getMyAppointments } from "../services/appointmentService";
import { changePassword } from "../services/authService";
import {
  clearOptionalProfile,
  getPatientProfile,
  updatePatientProfile,
} from "../services/patientService";
import { formatDate, getErrorMessage, getInitials } from "../utils/format";

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function Profile() {
  usePageTitle("My Profile");
  const { updateUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [history, setHistory] = useState([]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    avatar: "",
    dob: "",
    age: "",
    gender: "",
    bloodGroup: "",
    height: "",
    weight: "",
    address: "",
    ecName: "",
    ecPhone: "",
    ecRelation: "",
  });

  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwBusy, setPwBusy] = useState(false);

  const hydrate = (u) => {
    setForm({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      avatar: u.avatar || "",
      dob: u.profile?.dob || "",
      age: u.profile?.age ?? "",
      gender: u.profile?.gender || "",
      bloodGroup: u.profile?.bloodGroup || "",
      height: u.profile?.height ?? "",
      weight: u.profile?.weight ?? "",
      address: u.profile?.address || "",
      ecName: u.profile?.emergencyContact?.name || "",
      ecPhone: u.profile?.emergencyContact?.phone || "",
      ecRelation: u.profile?.emergencyContact?.relation || "",
    });
  };

  useEffect(() => {
    Promise.all([getPatientProfile(), getMyAppointments()])
      .then(([u, appts]) => {
        hydrate(u);
        setHistory(appts || []);
      })
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load profile")))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      toast.error("Image must be under 1MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, avatar: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        avatar: form.avatar,
        dob: form.dob,
        age: form.age,
        gender: form.gender,
        bloodGroup: form.bloodGroup,
        height: form.height,
        weight: form.weight,
        address: form.address,
        emergencyContact: {
          name: form.ecName,
          phone: form.ecPhone,
          relation: form.ecRelation,
        },
      };
      const data = await updatePatientProfile(payload);
      hydrate(data.user);
      updateUser({ name: data.user.name, phone: data.user.phone, avatar: data.user.avatar });
      toast.success("Profile saved successfully");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save profile"));
    } finally {
      setSaving(false);
    }
  };

  const handleClearOptional = async () => {
    setSaving(true);
    try {
      const data = await clearOptionalProfile();
      hydrate(data.user);
      updateUser({ avatar: "" });
      toast.success("Optional profile information cleared");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to clear optional fields"));
    } finally {
      setSaving(false);
      setClearOpen(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setPwBusy(true);
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password updated successfully");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update password"));
    } finally {
      setPwBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading profile..." />;

  return (
    <div>
      <div className="page-title">
        <h1>My Profile</h1>
        <p className="muted">Manage your personal health details, emergency contact, and password.</p>
      </div>

      <div className="dash-grid-2">
        <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleSave}>
          <div className="profile-head">
            <div className="avatar avatar-lg">
              {form.avatar ? <img src={form.avatar} alt={form.name} /> : <span>{getInitials(form.name)}</span>}
            </div>
            <div>
              <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
                <Icon name="upload" size={15} /> Change Photo
                <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
              </label>
              {form.avatar && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setForm((p) => ({ ...p, avatar: "" }))}
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="p-name">Full Name</label>
              <input id="p-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-email">Email</label>
              <input id="p-email" value={form.email} readOnly />
            </div>
            <div className="field">
              <label htmlFor="p-phone">Phone Number</label>
              <input id="p-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-dob">Date of Birth</label>
              <input id="p-dob" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-age">Age</label>
              <input id="p-age" type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-gender">Gender</label>
              <select id="p-gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="p-blood">Blood Group</label>
              <select id="p-blood" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg || "Select"}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="p-height">Height (cm)</label>
              <input id="p-height" type="number" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-weight">Weight (kg)</label>
              <input id="p-weight" type="number" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="p-address">Address</label>
              <input id="p-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          </div>

          <h3 className="subheading">Emergency Contact</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="ec-name">Contact Name</label>
              <input id="ec-name" value={form.ecName} onChange={(e) => setForm({ ...form, ecName: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ec-phone">Contact Phone</label>
              <input id="ec-phone" value={form.ecPhone} onChange={(e) => setForm({ ...form, ecPhone: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ec-rel">Relationship</label>
              <input id="ec-rel" value={form.ecRelation} onChange={(e) => setForm({ ...form, ecRelation: e.target.value })} />
            </div>
          </div>

          <div className="table-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Profile"}
            </button>
            <button type="button" className="btn btn-outline-danger" onClick={() => setClearOpen(true)}>
              Clear Optional Details
            </button>
          </div>
        </form>

        <div className="form-stack" style={{ marginTop: 0 }}>
          <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handlePasswordChange}>
            <h2>Update Password</h2>
            <div className="field">
              <label htmlFor="cur-pw">Current Password</label>
              <input
                id="cur-pw"
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="new-pw">New Password</label>
              <input
                id="new-pw"
                type="password"
                required
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="conf-pw">Confirm New Password</label>
              <input
                id="conf-pw"
                type="password"
                required
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-outline" disabled={pwBusy}>
              <Icon name="lock" size={16} /> {pwBusy ? "Updating..." : "Change Password"}
            </button>
          </form>

          <section className="card panel-card">
            <h2>Appointment History ({history.length})</h2>
            {history.length === 0 ? (
              <StateMessage icon="calendar" title="No appointments yet" />
            ) : (
              <ul className="appointment-list" style={{ marginTop: "0.75rem" }}>
                {history.slice(0, 6).map((a) => (
                  <li key={a._id} className="prescription-box">
                    <div className="appointment-title">
                      <strong>{a.doctor?.name}</strong>
                      <StatusBadge status={a.status} />
                    </div>
                    <small className="muted">
                      {formatDate(a.date)} at {a.time}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={clearOpen}
        title="Clear optional profile details?"
        text="This clears optional medical/address fields and profile photo while keeping your account, email, and appointment history intact."
        confirmLabel="Clear Optional Info"
        busy={saving}
        onConfirm={handleClearOptional}
        onClose={() => setClearOpen(false)}
      />
    </div>
  );
}
