import { useEffect, useState } from "react";
import Icon from "../../components/Icons";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  getDoctorAppointments,
  getDoctorPrescriptions,
  saveDoctorPrescription,
} from "../../services/doctorPortalService";
import { formatDate, getErrorMessage } from "../../utils/format";

const EMPTY_MED = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };

export default function DoctorPrescriptions() {
  usePageTitle("Prescriptions");
  const toast = useToast();
  const [prescriptions, setPrescriptions] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    appointmentId: "",
    diagnosis: "",
    remarks: "",
    advice: "",
    followUpDate: "",
    medicines: [{ ...EMPTY_MED }],
  });

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getDoctorPrescriptions(), getDoctorAppointments()])
      .then(([rxList, apptData]) => {
        if (!active) return;
        setPrescriptions(rxList);
        setAppointments(apptData.appointments || []);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load prescriptions"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const openNew = () => {
    const firstEligible = appointments.find((a) => !["Cancelled", "Rejected"].includes(a.status));
    setForm({
      appointmentId: firstEligible?._id || "",
      diagnosis: "",
      remarks: "",
      advice: "",
      followUpDate: "",
      medicines: [{ ...EMPTY_MED }],
    });
    setModalOpen(true);
  };

  const updateMed = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m, i) => (i === idx ? { ...m, [key]: val } : m)),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveDoctorPrescription(form);
      toast.success("Prescription saved & shared with patient");
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save prescription"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Prescriptions</h1>
          <p className="muted">Create and manage patient prescriptions and follow-up advice.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>
          <Icon name="plus" size={18} /> New Prescription
        </button>
      </div>

      {prescriptions.length === 0 ? (
        <StateMessage icon="fileText" title="No prescriptions issued yet" text="Click 'New Prescription' to issue one for a consultation." />
      ) : (
        <ul className="appointment-list">
          {prescriptions.map((rx) => (
            <li key={rx._id} className="card panel-card">
              <div className="panel-head" style={{ marginBottom: "0.5rem" }}>
                <div>
                  <h3>{rx.patient?.name} — {rx.diagnosis}</h3>
                  <small className="muted">
                    {rx.appointment?.date ? formatDate(rx.appointment.date) : ""} {rx.appointment?.time || ""}
                  </small>
                </div>
                {rx.followUpDate && (
                  <span className="badge badge-info">Follow-up: {formatDate(rx.followUpDate)}</span>
                )}
              </div>
              {rx.medicines?.length > 0 && (
                <p className="muted">
                  <strong>Medicines:</strong>{" "}
                  {rx.medicines.map((m) => `${m.name} (${m.dosage}, ${m.frequency}, ${m.duration})`).join(" · ")}
                </p>
              )}
              {rx.advice && <p className="muted"><strong>Advice:</strong> {rx.advice}</p>}
            </li>
          ))}
        </ul>
      )}

      <Modal open={modalOpen} title="Create Prescription" wide onClose={() => setModalOpen(false)}>
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="rx-appt">Select Appointment</label>
            <select
              id="rx-appt"
              required
              value={form.appointmentId}
              onChange={(e) => setForm({ ...form, appointmentId: e.target.value })}
            >
              <option value="">Choose appointment</option>
              {appointments
                .filter((a) => !["Cancelled", "Rejected"].includes(a.status))
                .map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.patient?.name} — {formatDate(a.date)} {a.time} ({a.status})
                  </option>
                ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="rx-diag">Diagnosis</label>
            <input id="rx-diag" required value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} placeholder="e.g. Viral Upper Respiratory Infection" />
          </div>

          <div className="field">
            <label>Medicines</label>
            {form.medicines.map((m, idx) => (
              <div key={idx} className="form-grid" style={{ marginBottom: "0.5rem" }}>
                <input placeholder="Medicine name" value={m.name} onChange={(e) => updateMed(idx, "name", e.target.value)} />
                <input placeholder="Dosage (e.g. 500mg)" value={m.dosage} onChange={(e) => updateMed(idx, "dosage", e.target.value)} />
                <input placeholder="Frequency (e.g. Twice daily)" value={m.frequency} onChange={(e) => updateMed(idx, "frequency", e.target.value)} />
                <input placeholder="Duration (e.g. 5 days)" value={m.duration} onChange={(e) => updateMed(idx, "duration", e.target.value)} />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setForm((p) => ({ ...p, medicines: [...p.medicines, { ...EMPTY_MED }] }))}
            >
              + Add Medicine
            </button>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rx-advice">Medical Advice</label>
              <input id="rx-advice" value={form.advice} onChange={(e) => setForm({ ...form, advice: e.target.value })} placeholder="Rest and hydration" />
            </div>
            <div className="field">
              <label htmlFor="rx-follow">Follow-up Date</label>
              <input id="rx-follow" type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="rx-rem">Consultation Remarks</label>
            <textarea id="rx-rem" rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving || !form.appointmentId}>
            {saving ? "Saving..." : "Save & Issue Prescription"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
