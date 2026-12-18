import { useEffect, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Icon from "../../components/Icons";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  addMedicalRecord,
  deleteMedicalRecord,
  getMedicalRecords,
} from "../../services/patientService";
import { formatDate, getErrorMessage } from "../../utils/format";

export default function MedicalRecords() {
  usePageTitle("Medical Records");
  const toast = useToast();
  const [data, setData] = useState({ records: [], prescriptions: [], consultations: [] });
  const [tab, setTab] = useState("Prescriptions");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRx, setSelectedRx] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    title: "",
    recordType: "Lab Report",
    description: "",
    fileName: "",
    fileType: "",
    fileData: "",
  });

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setError("");
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getMedicalRecords()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Failed to load medical records"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      toast.error("Please select a file smaller than 1.5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        fileName: file.name,
        fileType: file.type,
        fileData: String(reader.result),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Document title is required");
      return;
    }
    setBusy(true);
    try {
      await addMedicalRecord(form);
      toast.success("Medical document uploaded");
      setUploadOpen(false);
      setForm({ title: "", recordType: "Lab Report", description: "", fileName: "", fileType: "", fileData: "" });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteMedicalRecord(deleting._id);
      toast.success("Record deleted");
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete record"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Medical Records</h1>
          <p className="muted">Access your prescriptions, doctor consultation notes, and uploaded reports.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
          <Icon name="upload" size={18} /> Upload Document
        </button>
      </div>

      <div className="tabs" role="tablist">
        {[
          ["Prescriptions", data.prescriptions.length],
          ["Consultations", data.consultations.length],
          ["Documents", data.records.length],
        ].map(([name, count]) => (
          <button
            key={name}
            type="button"
            role="tab"
            aria-selected={tab === name}
            className={tab === name ? "active" : ""}
            onClick={() => setTab(name)}
          >
            {name} <span className="tab-count">{count}</span>
          </button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <StateMessage icon="alert" tone="error" title="Error" text={error} />}

      {!loading && !error && tab === "Prescriptions" && (
        data.prescriptions.length === 0 ? (
          <StateMessage icon="fileText" title="No prescriptions yet" text="Prescriptions issued by your doctors after consultations will appear here." />
        ) : (
          <ul className="appointment-list">
            {data.prescriptions.map((rx) => (
              <li key={rx._id} className="card appointment">
                <div className="appointment-body">
                  <h3>{rx.diagnosis}</h3>
                  <p className="muted">
                    {rx.doctor?.name} ({rx.doctor?.specialization}) ·{" "}
                    {rx.appointment?.date ? formatDate(rx.appointment.date) : ""}
                  </p>
                  <p className="muted">{rx.medicines?.length || 0} medicine(s) prescribed</p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedRx(rx)}>
                  View Prescription
                </button>
              </li>
            ))}
          </ul>
        )
      )}

      {!loading && !error && tab === "Consultations" && (
        data.consultations.length === 0 ? (
          <StateMessage icon="calendar" title="No completed consultations yet" />
        ) : (
          <ul className="appointment-list">
            {data.consultations.map((c) => (
              <li key={c._id} className="card appointment">
                <div className="appointment-body">
                  <h3>{c.doctor?.name} · {c.doctor?.specialization}</h3>
                  <p className="muted">{formatDate(c.date)} at {c.time}</p>
                  {c.diagnosis && <p><strong>Diagnosis:</strong> {c.diagnosis}</p>}
                  {c.doctorRemarks && <p><strong>Doctor Remarks:</strong> {c.doctorRemarks}</p>}
                </div>
                {c.prescription && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedRx({ ...c.prescription, doctor: c.doctor, appointment: c })}
                  >
                    View Rx
                  </button>
                )}
              </li>
            ))}
          </ul>
        )
      )}

      {!loading && !error && tab === "Documents" && (
        data.records.length === 0 ? (
          <StateMessage
            icon="upload"
            title="No uploaded documents"
            text="Upload lab reports, scans, or previous prescriptions for easy access."
          />
        ) : (
          <ul className="appointment-list">
            {data.records.map((rec) => (
              <li key={rec._id} className="card appointment">
                <div className="appointment-body">
                  <div className="appointment-title">
                    <h3>{rec.title}</h3>
                    <span className="badge badge-soft">{rec.recordType}</span>
                  </div>
                  {rec.description && <p className="muted">{rec.description}</p>}
                  <small className="muted">
                    {rec.fileName || "Note"} · {new Date(rec.createdAt).toLocaleDateString("en-IN")}
                  </small>
                </div>
                <div className="table-actions">
                  {rec.fileData && (
                    <a
                      href={rec.fileData}
                      download={rec.fileName || `${rec.title}.bin`}
                      className="btn btn-outline btn-sm"
                    >
                      <Icon name="download" size={15} /> Download
                    </a>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => setDeleting(rec)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      <Modal open={Boolean(selectedRx)} title="Prescription Details" wide onClose={() => setSelectedRx(null)}>
        {selectedRx && (
          <div className="prescription-box">
            <p><strong>Doctor:</strong> {selectedRx.doctor?.name} ({selectedRx.doctor?.qualification})</p>
            <p><strong>Diagnosis:</strong> {selectedRx.diagnosis}</p>
            {selectedRx.remarks && <p><strong>Remarks:</strong> {selectedRx.remarks}</p>}
            {selectedRx.medicines?.length > 0 && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Medicine</th>
                      <th>Dosage</th>
                      <th>Frequency</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRx.medicines.map((m, i) => (
                      <tr key={i}>
                        <td>{m.name}</td>
                        <td>{m.dosage}</td>
                        <td>{m.frequency}</td>
                        <td>{m.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {selectedRx.advice && <p><strong>Advice:</strong> {selectedRx.advice}</p>}
            {selectedRx.followUpDate && <p><strong>Follow-up Date:</strong> {formatDate(selectedRx.followUpDate)}</p>}
          </div>
        )}
      </Modal>

      <Modal open={uploadOpen} title="Upload Medical Document" onClose={() => setUploadOpen(false)}>
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleUpload}>
          <div className="field">
            <label htmlFor="rec-title">Document Title</label>
            <input
              id="rec-title"
              required
              placeholder="e.g. Complete Blood Count Report"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rec-type">Record Type</label>
            <select
              id="rec-type"
              value={form.recordType}
              onChange={(e) => setForm({ ...form, recordType: e.target.value })}
            >
              <option value="Lab Report">Lab Report</option>
              <option value="Prescription">Prescription</option>
              <option value="Document">Document</option>
              <option value="Consultation Note">Consultation Note</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="rec-desc">Notes / Description</label>
            <textarea
              id="rec-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rec-file">Attach File (PDF / Image, max 1.5MB)</label>
            <input id="rec-file" type="file" accept=".pdf,image/*" onChange={handleFileChange} />
            {form.fileName && <small className="muted">Selected: {form.fileName}</small>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Uploading..." : "Save Record"}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete medical record?"
        text={`Remove "${deleting?.title}" from your records?`}
        confirmLabel={busy ? "Deleting..." : "Delete"}
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
