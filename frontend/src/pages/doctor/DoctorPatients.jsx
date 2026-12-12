import { useEffect, useState } from "react";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  getDoctorPatientDetail,
  getDoctorPatients,
} from "../../services/doctorPortalService";
import { formatDate, getErrorMessage } from "../../utils/format";

export default function DoctorPatients() {
  usePageTitle("My Patients");
  const toast = useToast();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    getDoctorPatients()
      .then(setPatients)
      .catch((err) => toast.error(getErrorMessage(err, "Failed to load patients")))
      .finally(() => setLoading(false));
  }, [toast]);

  const openPatient = async (patientId) => {
    try {
      setDetail(await getDoctorPatientDetail(patientId));
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to load patient details"));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>My Patients</h1>
        <p className="muted">Patients who have booked consultations with you.</p>
      </div>

      {patients.length === 0 ? (
        <StateMessage icon="users" title="No patients yet" text="Patients appear here once they book an appointment with you." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Age / Blood Group</th>
                <th>Contact</th>
                <th>Total Visits</th>
                <th>Last Visit</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(({ patient, totalVisits, lastVisit }) => (
                <tr key={patient._id}>
                  <td><strong>{patient.name}</strong></td>
                  <td>{patient.profile?.age || "—"} · {patient.profile?.bloodGroup || "—"}</td>
                  <td>{patient.phone || patient.email}</td>
                  <td>{totalVisits}</td>
                  <td>{formatDate(lastVisit)}</td>
                  <td>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openPatient(patient._id)}>
                      View History
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(detail)} title={detail?.patient?.name || "Patient Record"} wide onClose={() => setDetail(null)}>
        {detail && (
          <div className="form-stack" style={{ marginTop: 0 }}>
            <div className="prescription-box">
              <p><strong>Email:</strong> {detail.patient.email} · <strong>Phone:</strong> {detail.patient.phone}</p>
              <p>
                <strong>Age:</strong> {detail.patient.profile?.age || "—"} ·{" "}
                <strong>Gender:</strong> {detail.patient.profile?.gender || "—"} ·{" "}
                <strong>Blood Group:</strong> {detail.patient.profile?.bloodGroup || "—"}
              </p>
              <p><strong>Address:</strong> {detail.patient.profile?.address || "—"}</p>
            </div>

            <h3>Appointment History ({detail.appointments.length})</h3>
            <ul className="appointment-list">
              {detail.appointments.map((a) => (
                <li key={a._id} className="prescription-box">
                  <div className="appointment-title">
                    <strong>{formatDate(a.date)} at {a.time}</strong>
                    <StatusBadge status={a.status} />
                  </div>
                  {a.reason && <p className="muted">Reason: {a.reason}</p>}
                  {a.diagnosis && <p>Diagnosis: {a.diagnosis}</p>}
                  {a.doctorRemarks && <p>Remarks: {a.doctorRemarks}</p>}
                </li>
              ))}
            </ul>

            {detail.prescriptions?.length > 0 && (
              <>
                <h3>Prescriptions ({detail.prescriptions.length})</h3>
                <ul className="appointment-list">
                  {detail.prescriptions.map((rx) => (
                    <li key={rx._id} className="prescription-box">
                      <strong>{rx.diagnosis}</strong>
                      <small className="muted">{rx.medicines?.map((m) => `${m.name} (${m.dosage})`).join(", ")}</small>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
