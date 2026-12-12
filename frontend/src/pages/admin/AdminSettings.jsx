import { useEffect, useState } from "react";
import Icon from "../../components/Icons";
import { Spinner } from "../../components/StateMessage";
import { useAuth } from "../../hooks/useAuth";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { getAdminSettings, updateAdminSettings } from "../../services/adminService";
import { changePassword } from "../../services/authService";
import { getErrorMessage } from "../../utils/format";

export default function AdminSettings() {
  usePageTitle("Admin Settings");
  const { user } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    platformName: "Doctor Care Appointment System",
    supportEmail: "",
    supportPhone: "",
    supportedLanguages: "English, Bengali, Hindi, Marathi",
    allowNewRegistrations: true,
    emergencyHelplinesText: "112 | National Emergency Number\n108 | Ambulance",
  });

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    getAdminSettings()
      .then((s) => {
        setSettings({
          platformName: s.platformName || "Doctor Care Appointment System",
          supportEmail: s.supportEmail || "",
          supportPhone: s.supportPhone || "",
          supportedLanguages: (s.supportedLanguages || ["English", "Bengali", "Hindi", "Marathi"]).join(", "),
          allowNewRegistrations: s.allowNewRegistrations !== false,
          emergencyHelplinesText: (s.emergencyHelplines || [])
            .map((h) => `${h.number} | ${h.label}`)
            .join("\n"),
        });
      })
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load settings")))
      .finally(() => setLoading(false));
  }, [toast]);

  const savePlatform = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const helplines = settings.emergencyHelplinesText
        .split("\n")
        .map((line) => line.split("|").map((p) => p.trim()))
        .filter(([number, label]) => number && label)
        .map(([number, label]) => ({ number, label }));

      await updateAdminSettings({
        platformName: settings.platformName,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        supportedLanguages: settings.supportedLanguages.split(",").map((s) => s.trim()).filter(Boolean),
        allowNewRegistrations: settings.allowNewRegistrations,
        emergencyHelplines: helplines,
      });
      toast.success("Platform settings saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save settings"));
    } finally {
      setSaving(false);
    }
  };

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
      toast.success("Admin password updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update password"));
    } finally {
      setPwBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Settings</h1>
        <p className="muted">Manage platform configuration, emergency helplines, languages, and admin security.</p>
      </div>

      <div className="dash-grid-2">
        <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={savePlatform}>
          <h2>Platform Settings</h2>
          <div className="field">
            <label htmlFor="as-name">Platform Name</label>
            <input id="as-name" value={settings.platformName} onChange={(e) => setSettings({ ...settings, platformName: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="as-email">Support Email</label>
            <input id="as-email" type="email" value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="as-phone">Support Phone</label>
            <input id="as-phone" value={settings.supportPhone} onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="as-lang">Supported Languages (comma separated)</label>
            <input id="as-lang" value={settings.supportedLanguages} onChange={(e) => setSettings({ ...settings, supportedLanguages: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="as-help">Emergency Helplines (one per line: number | label)</label>
            <textarea id="as-help" rows={4} value={settings.emergencyHelplinesText} onChange={(e) => setSettings({ ...settings, emergencyHelplinesText: e.target.value })} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={settings.allowNewRegistrations}
              onChange={(e) => setSettings({ ...settings, allowNewRegistrations: e.target.checked })}
            />
            Allow new patient registrations
          </label>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Platform Settings"}
          </button>
        </form>

        <div className="form-stack" style={{ marginTop: 0 }}>
          <section className="card panel-card">
            <h2>Admin Profile</h2>
            <p><strong>Name:</strong> {user?.name}</p>
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Role:</strong> Administrator</p>
          </section>

          <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={savePw}>
            <h2>Change Password</h2>
            <div className="field">
              <label htmlFor="ap-cur">Current Password</label>
              <input id="ap-cur" type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ap-new">New Password</label>
              <input id="ap-new" type="password" required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="ap-conf">Confirm New Password</label>
              <input id="ap-conf" type="password" required value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-outline" disabled={pwBusy}>
              <Icon name="lock" size={16} /> {pwBusy ? "Updating..." : "Change Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
