import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import { DoctorAvatar } from "../components/DoctorCard";
import Icon from "../components/Icons";
import Modal from "../components/Modal";
import StateMessage, { Spinner } from "../components/StateMessage";
import StatusBadge from "../components/StatusBadge";
import { useAppointments } from "../hooks/useAppointments";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import { cancelAppointment, rescheduleAppointment } from "../services/appointmentService";
import { getDoctorSlotsForDate } from "../services/doctorService";
import { submitReview } from "../services/patientService";
import { formatCurrency, formatDate, getErrorMessage, todayISO } from "../utils/format";

const TABS = ["All", "Upcoming", "Completed", "Cancelled"];
const ACTIVE_SET = new Set(["Pending", "Confirmed", "Upcoming"]);
const CANCELLED_SET = new Set(["Cancelled", "Rejected"]);

function matchesTab(status, tab) {
  if (tab === "All") return true;
  if (tab === "Upcoming") return ACTIVE_SET.has(status);
  if (tab === "Completed") return status === "Completed";
  if (tab === "Cancelled") return CANCELLED_SET.has(status);
  return true;
}

function MyAppointments() {
  const { t } = useLanguage();
  usePageTitle(t("myAppointments"));
  const toast = useToast();
  const { items, loading, error, retry, replaceItem } = useAppointments();

  const [tab, setTab] = useState("All");
  const [cancellingItem, setCancellingItem] = useState(null);
  const [busy, setBusy] = useState(false);

  const [detailItem, setDetailItem] = useState(null);
  const [rxItem, setRxItem] = useState(null);

  // Reschedule state
  const [reschedItem, setReschedItem] = useState(null);
  const [reschedDate, setReschedDate] = useState("");
  const [reschedTime, setReschedTime] = useState("");
  const [reschedSlots, setReschedSlots] = useState({ isAvailableOnDate: true, slots: [], unavailableSlots: [], reason: "" });

  // Review state
  const [reviewItem, setReviewItem] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const counts = useMemo(
    () => ({
      All: items.length,
      Upcoming: items.filter((i) => ACTIVE_SET.has(i.status)).length,
      Completed: items.filter((i) => i.status === "Completed").length,
      Cancelled: items.filter((i) => CANCELLED_SET.has(i.status)).length,
    }),
    [items]
  );

  const visible = items.filter((item) => matchesTab(item.status, tab));

  const handleCancel = async (reason) => {
    if (!cancellingItem) return;
    setBusy(true);
    try {
      const data = await cancelAppointment(cancellingItem._id, reason);
      replaceItem(data.appointment);
      toast.success(t("cancelledOk"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("errorTitle")));
    } finally {
      setBusy(false);
      setCancellingItem(null);
    }
  };

  const openReschedule = (item) => {
    setReschedItem(item);
    setReschedDate("");
    setReschedTime("");
    setReschedSlots({ isAvailableOnDate: true, slots: item.doctor?.availableSlots || [], unavailableSlots: [], reason: "" });
  };

  const handleReschedDate = async (date) => {
    setReschedDate(date);
    setReschedTime("");
    if (!date || !reschedItem?.doctor?._id) return;
    try {
      const info = await getDoctorSlotsForDate(reschedItem.doctor._id, date);
      setReschedSlots(info);
    } catch {
      setReschedSlots({ isAvailableOnDate: true, slots: reschedItem.doctor?.availableSlots || [], unavailableSlots: [], reason: "" });
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!reschedDate || !reschedTime) {
      toast.error("Select a new date and time slot");
      return;
    }
    setBusy(true);
    try {
      const data = await rescheduleAppointment(reschedItem._id, { date: reschedDate, time: reschedTime });
      replaceItem(data.appointment);
      toast.success("Appointment rescheduled");
      setReschedItem(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to reschedule"));
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await submitReview({
        appointmentId: reviewItem._id,
        rating,
        comment,
      });
      replaceItem({ ...reviewItem, review: data.review });
      toast.success("Thank you for your review!");
      setReviewItem(null);
      setComment("");
      setRating(5);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to submit review"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>{t("myAppointments")}</h1>
          <p className="muted">{t("appointmentsSubtitle")}</p>
        </div>
        <Link to="/patient/doctors" className="btn btn-primary">
          <Icon name="calendar" size={18} /> {t("bookNow")}
        </Link>
      </div>

      {loading && <Spinner label={t("loading")} />}

      {error && (
        <StateMessage
          icon="alert"
          tone="error"
          title={t("errorTitle")}
          action={
            <button type="button" className="btn btn-primary" onClick={retry}>
              {t("tryAgain")}
            </button>
          }
        />
      )}

      {!loading && !error && items.length === 0 && (
        <StateMessage
          icon="calendar"
          title={t("noAppointmentsTitle")}
          text={t("noAppointmentsText")}
          action={
            <Link to="/patient/doctors" className="btn btn-primary">
              {t("findDoctors")}
            </Link>
          }
        />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="tabs" role="tablist" aria-label={t("myAppointments")}>
            {TABS.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                className={tab === name ? "active" : ""}
                onClick={() => setTab(name)}
              >
                {name}
                <span className="tab-count">{counts[name] || 0}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <StateMessage icon="calendar" title={t("nothingHere")} />
          ) : (
            <ul className="appointment-list">
              {visible.map((item) => {
                const doctor = item.doctor;
                const isActive = ACTIVE_SET.has(item.status);
                const fee = item.consultationFee > 0 ? item.consultationFee : doctor?.consultationFee;

                return (
                  <li className="card appointment" key={item._id}>
                    {doctor && <DoctorAvatar doctor={doctor} />}

                    <div className="appointment-body">
                      <div className="appointment-title">
                        <h3>{doctor?.name || t("doctorLabel")}</h3>
                        <StatusBadge status={item.status} />
                      </div>
                      {doctor && <p className="doctor-specialty">{doctor.specialization}</p>}

                      <ul className="meta-list meta-inline">
                        <li>
                          <Icon name="calendar" size={16} /> {formatDate(item.date)}
                        </li>
                        <li>
                          <Icon name="clock" size={16} /> {item.time}
                        </li>
                        {doctor?.hospital && (
                          <li>
                            <Icon name="hospital" size={16} /> {doctor.hospital}
                          </li>
                        )}
                        {fee !== undefined && <li>Fee: {formatCurrency(fee)}</li>}
                        <li>Booked: {new Date(item.createdAt).toLocaleDateString("en-IN")}</li>
                      </ul>

                      {item.reason && (
                        <p className="appointment-reason">
                          <strong>{t("reason")}:</strong> {item.reason}
                        </p>
                      )}
                      {item.doctorRemarks && (
                        <p className="appointment-reason">
                          <strong>Doctor Remarks:</strong> {item.doctorRemarks}
                        </p>
                      )}
                    </div>

                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setDetailItem(item)}
                      >
                        Details
                      </button>

                      {item.prescription && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setRxItem(item)}
                        >
                          Prescription
                        </button>
                      )}

                      {item.status === "Completed" && !item.review && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setReviewItem(item);
                            setRating(5);
                            setComment("");
                          }}
                        >
                          Rate Doctor
                        </button>
                      )}

                      {isActive && (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openReschedule(item)}
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => setCancellingItem(item)}
                          >
                            {t("cancelAppointment")}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(cancellingItem)}
        title={t("cancelTitle")}
        text={t("cancelText")}
        confirmLabel={busy ? t("cancelling") : t("yesCancel")}
        cancelLabel={t("keepIt")}
        requireReason={false}
        busy={busy}
        onConfirm={handleCancel}
        onClose={() => setCancellingItem(null)}
      />

      <Modal open={Boolean(detailItem)} title="Appointment Details" onClose={() => setDetailItem(null)}>
        {detailItem && (
          <div className="prescription-box">
            <p><strong>Doctor:</strong> {detailItem.doctor?.name} ({detailItem.doctor?.specialization})</p>
            <p><strong>Date & Time:</strong> {formatDate(detailItem.date)} at {detailItem.time}</p>
            <p><strong>Status:</strong> <StatusBadge status={detailItem.status} /></p>
            <p><strong>Fee:</strong> {formatCurrency(detailItem.consultationFee || detailItem.doctor?.consultationFee)}</p>
            {detailItem.reason && <p><strong>Reason:</strong> {detailItem.reason}</p>}
            {detailItem.symptoms && <p><strong>Symptoms:</strong> {detailItem.symptoms}</p>}
            {detailItem.medicalNotes && <p><strong>Medical Notes:</strong> {detailItem.medicalNotes}</p>}
            {detailItem.diagnosis && <p><strong>Diagnosis:</strong> {detailItem.diagnosis}</p>}
            {detailItem.doctorRemarks && <p><strong>Doctor Remarks:</strong> {detailItem.doctorRemarks}</p>}
            {detailItem.cancellationReason && (
              <p><strong>Cancellation Reason:</strong> {detailItem.cancellationReason}</p>
            )}
            {detailItem.rejectionReason && (
              <p><strong>Rejection Reason:</strong> {detailItem.rejectionReason}</p>
            )}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(rxItem)} title="Prescription" wide onClose={() => setRxItem(null)}>
        {rxItem?.prescription && (
          <div className="prescription-box">
            <p><strong>Doctor:</strong> {rxItem.doctor?.name}</p>
            <p><strong>Diagnosis:</strong> {rxItem.prescription.diagnosis}</p>
            {rxItem.prescription.remarks && <p><strong>Remarks:</strong> {rxItem.prescription.remarks}</p>}
            {rxItem.prescription.medicines?.length > 0 && (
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
                    {rxItem.prescription.medicines.map((m, i) => (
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
            {rxItem.prescription.advice && <p><strong>Advice:</strong> {rxItem.prescription.advice}</p>}
            {rxItem.prescription.followUpDate && (
              <p><strong>Follow-up:</strong> {formatDate(rxItem.prescription.followUpDate)}</p>
            )}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(reschedItem)} title="Reschedule Appointment" onClose={() => setReschedItem(null)}>
        {reschedItem && (
          <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleRescheduleSubmit}>
            <p className="muted">
              Current slot: {formatDate(reschedItem.date)} at {reschedItem.time}
            </p>
            <div className="field">
              <label htmlFor="resched-date">New Date</label>
              <input
                id="resched-date"
                type="date"
                min={todayISO()}
                value={reschedDate}
                onChange={(e) => handleReschedDate(e.target.value)}
                required
              />
            </div>
            {reschedDate && !reschedSlots.isAvailableOnDate && (
              <div className="alert alert-error">{reschedSlots.reason}</div>
            )}
            {reschedDate && reschedSlots.isAvailableOnDate && (
              <div className="slot-options">
                {(reschedSlots.slots || []).map((slot) => {
                  const taken = (reschedSlots.unavailableSlots || []).includes(slot);
                  return (
                    <label key={slot} className={`slot-option ${taken ? "disabled" : ""}`}>
                      <input
                        type="radio"
                        name="reschedTime"
                        value={slot}
                        disabled={taken}
                        checked={reschedTime === slot}
                        onChange={() => setReschedTime(slot)}
                      />
                      <span>{slot}</span>
                    </label>
                  );
                })}
              </div>
            )}
            <button type="submit" className="btn btn-primary" disabled={busy || !reschedTime}>
              {busy ? "Saving..." : "Confirm Reschedule"}
            </button>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(reviewItem)} title="Rate & Review Consultation" onClose={() => setReviewItem(null)}>
        {reviewItem && (
          <form className="form-stack" style={{ marginTop: 0 }} onSubmit={handleReviewSubmit}>
            <p className="muted">Consultation with {reviewItem.doctor?.name}</p>
            <div className="field">
              <label>Rating</label>
              <div className="star-row" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${star <= rating ? "active" : ""}`}
                    onClick={() => setRating(star)}
                    aria-label={`${star} stars`}
                  >
                    <Icon name="star" size={24} className={star <= rating ? "icon-star" : ""} />
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="rev-comment">Your Feedback</label>
              <textarea
                id="rev-comment"
                rows={3}
                maxLength={600}
                placeholder="Share your experience with the doctor..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default MyAppointments;
