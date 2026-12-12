import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DoctorAvatar } from "../components/DoctorCard";
import FormField from "../components/FormField";
import Icon from "../components/Icons";
import StateMessage, { Spinner } from "../components/StateMessage";
import { useAuth } from "../hooks/useAuth";
import { useDoctor } from "../hooks/useDoctor";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import { createAppointment } from "../services/appointmentService";
import { getDoctorSlotsForDate } from "../services/doctorService";
import { formatCurrency, formatDate, getErrorMessage, todayISO } from "../utils/format";

function Appointment() {
  const { doctorId } = useParams();
  const { t } = useLanguage();
  usePageTitle(t("bookYourAppointment"));
  const { user } = useAuth();
  const toast = useToast();
  const { doctor, loading, error } = useDoctor(doctorId);

  const [form, setForm] = useState({
    date: "",
    time: "",
    reason: "",
    symptoms: "",
    medicalNotes: "",
  });
  const [slotInfo, setSlotInfo] = useState({
    isAvailableOnDate: true,
    reason: "",
    slots: [],
    unavailableSlots: [],
  });
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const latestRequest = useRef(0);

  const loadAvailability = async (date) => {
    const requestId = ++latestRequest.current;
    setSlotsLoading(true);
    try {
      const info = await getDoctorSlotsForDate(doctorId, date);
      if (requestId === latestRequest.current) {
        setSlotInfo(info);
      }
    } catch {
      if (requestId === latestRequest.current) {
        setSlotInfo({ isAvailableOnDate: true, reason: "", slots: doctor?.availableSlots || [], unavailableSlots: [] });
      }
    } finally {
      if (requestId === latestRequest.current) setSlotsLoading(false);
    }
  };

  const handleDateChange = (event) => {
    const date = event.target.value;
    setForm((current) => ({ ...current, date, time: "" }));
    setFormError("");
    if (date) loadAvailability(date);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.date || !form.time) {
      setFormError(`${t("chooseDate")} / ${t("chooseTime")}`);
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const data = await createAppointment({ doctor: doctorId, ...form });
      setConfirmed(data.appointment);
      toast.success("Appointment booked successfully!");
      window.scrollTo({ top: 0 });
    } catch (err) {
      const msg = getErrorMessage(err, t("bookingFailed"));
      setFormError(msg);
      toast.error(msg);

      if (err.response?.status === 409) {
        setForm((current) => ({ ...current, time: "" }));
        loadAvailability(form.date);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label={t("loading")} />;

  if (error || !doctor) {
    return (
      <StateMessage
        icon="alert"
        tone="error"
        title={t("doctorNotFound")}
        text={t("doctorNotFoundMessage")}
        action={
          <Link to="/patient/doctors" className="btn btn-primary">
            <Icon name="arrowLeft" size={18} /> {t("backToDoctors")}
          </Link>
        }
      />
    );
  }

  if (confirmed) {
    return (
      <div className="card confirmation">
        <span className="confirmation-icon">
          <Icon name="check" size={32} />
        </span>
        <h1>{t("appointmentBooked")}</h1>
        <p>
          {t("appointmentSuccessWith")} <strong>{doctor.name}</strong>{" "}
          {t("appointmentSuccessfullyBooked")}
        </p>

        <dl className="summary-list">
          <div>
            <dt>{t("doctorLabel")}</dt>
            <dd>{doctor.name}</dd>
          </div>
          <div>
            <dt>{t("dateLabel")}</dt>
            <dd>{formatDate(confirmed.date)}</dd>
          </div>
          <div>
            <dt>{t("timeLabel")}</dt>
            <dd>{confirmed.time}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{confirmed.status}</dd>
          </div>
          <div>
            <dt>{t("feeLabel")}</dt>
            <dd>{formatCurrency(confirmed.consultationFee || doctor.consultationFee)}</dd>
          </div>
        </dl>

        <div className="confirmation-actions">
          <Link to="/patient/appointments" className="btn btn-primary">
            {t("viewMyAppointments")}
          </Link>
          <Link to="/patient/doctors" className="btn btn-outline">
            {t("backToDoctors")}
          </Link>
        </div>
      </div>
    );
  }

  const slots = form.date ? slotInfo.slots || [] : doctor.availableSlots || [];

  return (
    <div>
      <Link to={`/patient/doctors/${doctor._id}`} className="back-link">
        <Icon name="arrowLeft" size={18} /> {doctor.name}
      </Link>

      <div className="page-title">
        <h1>{t("bookYourAppointment")}</h1>
        <p className="muted">{t("scheduleConsultation")}</p>
      </div>

      <div className="booking-layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          <h2 className="subheading">{t("bookingFor")}</h2>
          <div className="form-grid">
            <FormField id="patient-name" label={t("fullName")} value={user.name} readOnly />
            <FormField
              id="patient-email"
              label={t("emailAddress")}
              type="email"
              value={user.email}
              readOnly
            />
            <FormField
              id="patient-phone"
              label={t("phoneNumber")}
              type="tel"
              value={user.phone || ""}
              readOnly
            />
          </div>

          <h2 className="subheading">{t("appointmentDate")}</h2>
          <FormField
            id="date"
            label={t("chooseDate")}
            type="date"
            min={todayISO()}
            value={form.date}
            onChange={handleDateChange}
            required
          />

          <fieldset className="slot-picker">
            <legend>{t("chooseTime")}</legend>

            {slots.length === 0 && <p className="muted">{t("noSlotsListed")}</p>}
            {slots.length > 0 && !form.date && <p className="muted">{t("pickDateFirst")}</p>}
            {form.date && slotsLoading && <p className="muted">Checking doctor availability...</p>}
            {form.date && !slotsLoading && !slotInfo.isAvailableOnDate && (
              <div className="alert alert-error">{slotInfo.reason}</div>
            )}

            {form.date && !slotsLoading && slotInfo.isAvailableOnDate && slots.length > 0 && (
              <div className="slot-options">
                {slots.map((slot) => {
                  const taken = (slotInfo.unavailableSlots || []).includes(slot);
                  return (
                    <label key={slot} className={`slot-option ${taken ? "disabled" : ""}`}>
                      <input
                        type="radio"
                        name="time"
                        value={slot}
                        checked={form.time === slot}
                        disabled={taken}
                        onChange={() => setForm((current) => ({ ...current, time: slot }))}
                      />
                      <span>
                        {slot}
                        {taken && <small>Unavailable</small>}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <FormField
            id="reason"
            label={`${t("reasonForVisit")} (${t("optional")})`}
            placeholder={t("reasonPlaceholder")}
            maxLength={300}
            value={form.reason}
            onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
          />

          <FormField
            id="symptoms"
            as="textarea"
            rows={2}
            label={`Symptoms (${t("optional")})`}
            placeholder="e.g. Fever for 2 days, mild headache"
            maxLength={400}
            value={form.symptoms}
            onChange={(event) => setForm((current) => ({ ...current, symptoms: event.target.value }))}
          />

          <FormField
            id="medicalNotes"
            as="textarea"
            rows={2}
            label={`Medical Notes / Allergies (${t("optional")})`}
            placeholder="e.g. Currently taking Vitamin D, allergic to penicillin"
            maxLength={400}
            value={form.medicalNotes}
            onChange={(event) =>
              setForm((current) => ({ ...current, medicalNotes: event.target.value }))
            }
          />

          {formError && (
            <div className="alert alert-error" role="alert">
              <Icon name="alert" size={18} /> {formError}
            </div>
          )}

          <p className="privacy-note">
            <Icon name="shield" size={16} /> {t("privacyNote")}
          </p>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={submitting || slots.length === 0 || !slotInfo.isAvailableOnDate}
          >
            {submitting ? t("confirming") : t("confirmAppointment")}
          </button>
        </form>

        <aside className="card summary-card">
          <DoctorAvatar doctor={doctor} size="lg" />
          <h2>{doctor.name}</h2>
          <p className="doctor-specialty">{doctor.specialization}</p>
          <ul className="meta-list">
            {doctor.hospital && (
              <li>
                <Icon name="hospital" size={17} /> {doctor.hospital}
              </li>
            )}
            {doctor.location && (
              <li>
                <Icon name="pin" size={17} /> {doctor.location}
              </li>
            )}
          </ul>
          <div className="fee-box">
            <span>{t("consultationFee")}</span>
            <strong>{formatCurrency(doctor.consultationFee)}</strong>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Appointment;
