import { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  acceptDoctorAppointment,
  cancelDoctorAppointment,
  completeDoctorAppointment,
  getDoctorAppointments,
  rejectDoctorAppointment,
  rescheduleDoctorAppointment,
  updateDoctorRemarks,
} from "../../services/doctorPortalService";
import { formatDate, getErrorMessage, todayISO } from "../../utils/format";

const TABS = ["Today", "Pending", "Upcoming", "Completed", "Cancelled", "All"];

function filterByTab(a, tab) {
  if (tab === "All") return true;
  if (tab === "Today") return a.date === todayISO();
  if (tab === "Pending") return a.status === "Pending";
  if (tab === "Upcoming") return ["Confirmed", "Upcoming"].includes(a.status);
  if (tab === "Completed") return a.status === "Completed";
  if (tab === "Cancelled") return ["Cancelled", "Rejected"].includes(a.status);
  return true;
}

export default function DoctorAppointments() {
  usePageTitle("My Appointments");
  const toast = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("All");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [detail, setDetail] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'reject'|'cancel'|'complete', appt }
  const [remarksAppt, setRemarksAppt] = useState(null);
  const [remarksForm, setRemarksForm] = useState({ diagnosis: "", doctorRemarks: "" });
  const [reschedAppt, setReschedAppt] = useState(null);
  const [reschedForm, setReschedForm] = useState({ date: "", time: "" });

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getDoctorAppointments()
      .then((d) => {
        if (active) setData(d);
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load appointments"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick, toast]);

  const appointments = data?.appointments || [];
  const counts = useMemo(() => {
    const c = {};
    TABS.forEach((t) => {
      c[t] = appointments.filter((a) => filterByTab(a, t)).length;
    });
    return c;
  }, [appointments]);

  const visible = appointments.filter((a) => filterByTab(a, tab));

  const handleAccept = async (id) => {
    setBusy(true);
    try {
      await acceptDoctorAppointment(id);
      toast.success("Appointment confirmed");
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to accept"));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDialog = async (reason) => {
    if (!confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction.type === "reject") {
        await rejectDoctorAppointment(confirmAction.appt._id, reason);
        toast.success("Appointment rejected");
      } else if (confirmAction.type === "cancel") {
        await cancelDoctorAppointment(confirmAction.appt._id, reason);
        toast.success("Appointment cancelled");
      } else if (confirmAction.type === "complete") {
        await completeDoctorAppointment(confirmAction.appt._id);
        toast.success("Appointment marked as completed");
      }
      setConfirmAction(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Action failed"));
    } finally {
      setBusy(false);
    }
  };

  const saveRemarks = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateDoctorRemarks(remarksAppt._id, remarksForm);
      toast.success("Consultation remarks saved");
      setRemarksAppt(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save remarks"));
    } finally {
      setBusy(false);
    }
  };

  const saveReschedule = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await rescheduleDoctorAppointment(reschedAppt._id, reschedForm);
      toast.success("Appointment rescheduled");
      setReschedAppt(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to reschedule"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>My Appointments</h1>
        <p className="muted">Accept, reject, complete, reschedule, or add consultation remarks.</p>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t} <span className="tab-count">{counts[t] || 0}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <StateMessage icon="calendar" title="No appointments in this view" />
      ) : (
        <ul className="appointment-list">
          {visible.map((a) => {
            const isActive = ["Pending", "Confirmed", "Upcoming"].includes(a.status);
            return (
              <li key={a._id} className="card appointment">
                <div className="appointment-body">
                  <div className="appointment-title">
                    <h3>{a.patient?.name}</h3>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="muted">
                    {formatDate(a.date)} at {a.time} · {a.patient?.phone || "No phone"}
                  </p>
                  {a.reason && <p className="appointment-reason"><strong>Reason:</strong> {a.reason}</p>}
                  {a.symptoms && <p className="appointment-reason"><strong>Symptoms:</strong> {a.symptoms}</p>}
                </div>

                <div className="table-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetail(a)}>
                    Patient Details
                  </button>

                  {a.status === "Pending" && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busy}
                        onClick={() => handleAccept(a._id)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setConfirmAction({ type: "reject", appt: a })}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {isActive && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setConfirmAction({ type: "complete", appt: a })}
                      >
                        Complete
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setReschedAppt(a);
                          setReschedForm({ date: a.date, time: a.time });
                        }}
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => setConfirmAction({ type: "cancel", appt: a })}
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      setRemarksAppt(a);
                      setRemarksForm({
                        diagnosis: a.diagnosis || "",
                        doctorRemarks: a.doctorRemarks || "",
                      });
                    }}
                  >
                    Remarks
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={Boolean(detail)} title="Patient & Appointment Details" onClose={() => setDetail(null)}>
        {detail && (
          <div className="prescription-box">
            <p><strong>Patient:</strong> {detail.patient?.name}</p>
            <p><strong>Phone:</strong> {detail.patient?.phone || "—"}</p>
            <p><strong>Email:</strong> {detail.patient?.email || "—"}</p>
            <p><strong>Age / Blood Group:</strong> {detail.patient?.profile?.age || "—"} / {detail.patient?.profile?.bloodGroup || "—"}</p>
            <p><strong>Date & Time:</strong> {formatDate(detail.date)} at {detail.time}</p>
            {detail.reason && <p><strong>Reason:</strong> {detail.reason}</p>}
            {detail.symptoms && <p><strong>Symptoms:</strong> {detail.symptoms}</p>}
            {detail.medicalNotes && <p><strong>Medical Notes:</strong> {detail.medicalNotes}</p>}
            {detail.diagnosis && <p><strong>Diagnosis:</strong> {detail.diagnosis}</p>}
            {detail.doctorRemarks && <p><strong>Remarks:</strong> {detail.doctorRemarks}</p>}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(remarksAppt)} title="Consultation Remarks" onClose={() => setRemarksAppt(null)}>
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={saveRemarks}>
          <div className="field">
            <label htmlFor="rem-diag">Diagnosis</label>
            <input
              id="rem-diag"
              value={remarksForm.diagnosis}
              onChange={(e) => setRemarksForm({ ...remarksForm, diagnosis: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="rem-notes">Consultation Remarks</label>
            <textarea
              id="rem-notes"
              rows={3}
              value={remarksForm.doctorRemarks}
              onChange={(e) => setRemarksForm({ ...remarksForm, doctorRemarks: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Save Remarks"}
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(reschedAppt)} title="Reschedule Appointment" onClose={() => setReschedAppt(null)}>
        <form className="form-stack" style={{ marginTop: 0 }} onSubmit={saveReschedule}>
          <div className="field">
            <label htmlFor="dr-date">New Date</label>
            <input
              id="dr-date"
              type="date"
              min={todayISO()}
              required
              value={reschedForm.date}
              onChange={(e) => setReschedForm({ ...reschedForm, date: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="dr-time">New Time Slot</label>
            <select
              id="dr-time"
              required
              value={reschedForm.time}
              onChange={(e) => setReschedForm({ ...reschedForm, time: e.target.value })}
            >
              {(data?.doctor?.availableSlots || []).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving..." : "Confirm Reschedule"}
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "complete"
            ? "Mark consultation completed?"
            : confirmAction?.type === "reject"
            ? "Reject appointment request?"
            : "Cancel this appointment?"
        }
        text={`Patient: ${confirmAction?.appt?.patient?.name} (${confirmAction?.appt?.date} ${confirmAction?.appt?.time})`}
        confirmLabel={
          confirmAction?.type === "complete"
            ? "Mark Completed"
            : confirmAction?.type === "reject"
            ? "Reject"
            : "Cancel Appointment"
        }
        tone={confirmAction?.type === "complete" ? "primary" : "danger"}
        requireReason={confirmAction?.type !== "complete"}
        reasonLabel="Reason"
        busy={busy}
        onConfirm={handleConfirmDialog}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
}
