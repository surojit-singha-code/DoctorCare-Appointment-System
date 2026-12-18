import { useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Icon from "../../components/Icons";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  createAdminSpecialization,
  deleteAdminSpecialization,
  getAdminSpecializations,
  updateAdminSpecialization,
} from "../../services/adminService";
import { getErrorMessage } from "../../utils/format";

export default function AdminSpecializations() {
  usePageTitle("Specialization Management");
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminSpecializations()
      .then((d) => {
        if (active) setItems(d);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load specializations"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (modal.mode === "add") {
        await createAdminSpecialization(form);
        toast.success("Specialization added");
      } else {
        await updateAdminSpecialization(modal.item._id, form);
        toast.success("Specialization updated");
      }
      setModal(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save specialization"));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteAdminSpecialization(deleting._id);
      toast.success("Specialization removed");
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Cannot delete specialization"));
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Specialization Management</h1>
          <p className="muted">Add, rename, or remove unused medical specializations.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setForm({ name: "", description: "" });
            setModal({ mode: "add" });
          }}
        >
          <Icon name="plus" size={18} /> Add Specialization
        </button>
      </div>

      {items.length === 0 ? (
        <StateMessage icon="award" title="No specializations configured" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Specialization</th>
                <th>Description</th>
                <th>Assigned Doctors</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s._id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.description || "—"}</td>
                  <td>{s.doctorCount || 0}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setForm({ name: s.name, description: s.description || "" });
                          setModal({ mode: "edit", item: s });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setDeleting(s)}
                      >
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

      <Modal open={Boolean(modal)} title={modal?.mode === "add" ? "Add Specialization" : "Edit Specialization"} onClose={() => setModal(null)}>
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleSave}>
          <div className="field">
            <label htmlFor="sp-name">Name</label>
            <input id="sp-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="sp-desc">Description</label>
            <textarea id="sp-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Save"}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove "${deleting?.name}"?`}
        text={
          deleting?.doctorCount > 0
            ? `This specialization currently has ${deleting.doctorCount} assigned doctor(s) and cannot be deleted until reassigned.`
            : "Remove this unused specialization?"
        }
        confirmLabel="Remove"
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
