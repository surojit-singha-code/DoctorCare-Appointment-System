import { useState } from "react";
import Icon from "../../components/Icons";
import { useAuth } from "../../hooks/useAuth";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { changePassword, updateAccountSettings } from "../../services/authService";
import { getErrorMessage } from "../../utils/format";

export default function DoctorSettings() {
  usePageTitle("Settings");
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwBusy, setPwBusy] = useState(false);

  const [prefs, setPrefs] = useState({
    language: user?.language || "English",
    emailNotifications: user?.settings?.emailNotifications ?? true,
    smsNotifications: user?.settings?.smsNotifications ?? false,
  });

  const savePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setPwBusy(true);
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast.success("Password updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update password"));
    } finally {
      setPwBusy(false);
    }
  };

  const savePrefs = async (e) => {
    e.preventDefault();
    try {
      const res = await updateAccountSettings(prefs);
      updateUser(res.user);
      toast.success("Preferences saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save preferences"));
    }
  };

  return (
    <div>
      <div className="page-title">
        <h1>Settings</h1>
        <p className="muted">Manage your account security and notification preferences.</p>
      </div>

      <div className="dash-grid-2">
        <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={savePw}>
          <h2>Change Password</h2>
          <div className="field">
            <label htmlFor="d-cur">Current Password</label>
            <input id="d-cur" type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-new">New Password</label>
            <input id="d-new" type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="d-conf">Confirm New Password</label>
            <input id="d-conf" type="password" required value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={pwBusy}>
            <Icon name="lock" size={16} /> {pwBusy ? "Updating..." : "Update Password"}
          </button>
        </form>

        <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={savePrefs}>
          <h2>Notification & Language Preferences</h2>
          <div className="field">
            <label htmlFor="d-lang">Account Language</label>
            <select id="d-lang" value={prefs.language} onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}>
              {["English", "Bengali", "Hindi", "Marathi", "Tamil", "Telugu", "Kannada"].map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={prefs.emailNotifications}
              onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })}
            />
            Email notifications for new appointments
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={prefs.smsNotifications}
              onChange={(e) => setPrefs({ ...prefs, smsNotifications: e.target.checked })}
            />
            SMS alerts for schedule changes
          </label>
          <button type="submit" className="btn btn-outline">Save Preferences</button>
        </form>
      </div>
    </div>
  );
}
