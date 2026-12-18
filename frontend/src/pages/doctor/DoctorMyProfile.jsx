import { useEffect, useState } from "react";
import Icon from "../../components/Icons";
import { Spinner } from "../../components/StateMessage";
import { useAuth } from "../../hooks/useAuth";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  getDoctorOwnProfile,
  updateDoctorOwnProfile,
} from "../../services/doctorPortalService";
import { getErrorMessage, getInitials } from "../../utils/format";

export default function DoctorMyProfile() {
  usePageTitle("My Profile");
  const { updateUser } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingCreds, setPendingCreds] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    image: "",
    specialization: "",
    qualification: "",
    registrationNumber: "",
    experience: "",
    consultationFee: "",
    languages: "English",
    hospital: "",
    location: "",
    clinicAddress: "",
    bio: "",
  });

  const hydrate = (doctor, user) => {
    setPendingCreds(doctor.pendingCredentialChanges || null);
    setForm({
      name: doctor.name || "",
      email: doctor.email || user?.email || "",
      phone: doctor.phone || user?.phone || "",
      image: doctor.image || "",
      specialization: doctor.specialization || "",
      qualification: doctor.qualification || "",
      registrationNumber: doctor.registrationNumber || "",
      experience: doctor.experience ?? 0,
      consultationFee: doctor.consultationFee ?? 500,
      languages: (doctor.languages || ["English"]).join(", "),
      hospital: doctor.hospital || "",
      location: doctor.location || "",
      clinicAddress: doctor.clinicAddress || "",
      bio: doctor.bio || "",
    });
  };

  useEffect(() => {
    getDoctorOwnProfile()
      .then(({ doctor, user }) => hydrate(doctor, user))
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load profile")))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      toast.error("Profile picture must be under 1MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((p) => ({ ...p, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        experience: Number(form.experience) || 0,
        consultationFee: Number(form.consultationFee) || 0,
        languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
      };
      const data = await updateDoctorOwnProfile(payload);
      hydrate(data.doctor, { email: form.email, phone: form.phone });
      updateUser({ phone: data.doctor.phone, avatar: data.doctor.image });
      toast.success(data.message || "Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>My Profile</h1>
        <p className="muted">
          Manage your clinical profile. Changes to verified credentials (Name, Specialization, Qualification, Registration No.) are submitted for Admin verification.
        </p>
      </div>

      {pendingCreds && (
        <div className="alert alert-info" style={{ marginBottom: "1rem" }}>
          <Icon name="info" size={18} />
          Pending Admin verification for credential changes: {Object.keys(pendingCreds).filter((k) => k !== "requestedAt").join(", ")}
        </div>
      )}

      <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleSubmit}>
        <div className="profile-head">
          <div className="avatar avatar-lg">
            {form.image ? <img src={form.image} alt={form.name} /> : <span>{getInitials(form.name)}</span>}
          </div>
          <div>
            <label className="btn btn-outline btn-sm" style={{ cursor: "pointer" }}>
              <Icon name="upload" size={15} /> Upload Photo
              <input type="file" accept="image/*" hidden onChange={handleImage} />
            </label>
          </div>
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="d-name">Full Name (Admin Verified)</label>
            <input id="d-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-email">Email</label>
            <input id="d-email" value={form.email} readOnly />
          </div>
          <div className="field">
            <label htmlFor="d-phone">Phone Number</label>
            <input id="d-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-spec">Specialization (Admin Verified)</label>
            <input id="d-spec" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-qual">Qualifications (Admin Verified)</label>
            <input id="d-qual" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-reg">Medical Registration No. (Admin Verified)</label>
            <input id="d-reg" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-exp">Experience (Years)</label>
            <input id="d-exp" type="number" min="0" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-fee">Consultation Fee (₹)</label>
            <input id="d-fee" type="number" min="0" value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-lang">Languages (comma separated)</label>
            <input id="d-lang" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-hosp">Clinic / Hospital Name</label>
            <input id="d-hosp" value={form.hospital} onChange={(e) => setForm({ ...form, hospital: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-loc">City / Location</label>
            <input id="d-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-addr">Clinic Address</label>
            <input id="d-addr" value={form.clinicAddress} onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })} />
          </div>
        </div>

        <div className="field">
          <label htmlFor="d-bio">Professional Biography</label>
          <textarea id="d-bio" rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
