import { Link, useParams } from "react-router-dom";
import { DoctorAvatar } from "../components/DoctorCard";
import Icon from "../components/Icons";
import StateMessage, { Spinner } from "../components/StateMessage";
import { useAuth } from "../hooks/useAuth";
import { useDoctor } from "../hooks/useDoctor";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";
import { formatCurrency } from "../utils/format";

function DoctorProfile() {
  const { id } = useParams();
  const { t } = useLanguage();
  const { user } = useAuth();
  const isPatient = user?.role === "user";
  const doctorsPath = isPatient ? "/patient/doctors" : "/doctors";
  const bookPath = isPatient ? `/patient/book/${id}` : `/appointment/${id}`;
  const { doctor, loading, error } = useDoctor(id);
  usePageTitle(doctor?.name || t("doctors"));

  if (loading) {
    return (
      <div className={isPatient ? "" : "container section"}>
        <Spinner label={t("loading")} />
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div className={isPatient ? "" : "container section"}>
        <StateMessage
          icon="alert"
          tone="error"
          title={t("doctorNotFound")}
          text={t("doctorNotFoundMessage")}
          action={
            <Link to={doctorsPath} className="btn btn-primary">
              <Icon name="arrowLeft" size={18} /> {t("backToDoctors")}
            </Link>
          }
        />
      </div>
    );
  }

  const workingDays = doctor.availability?.workingDays?.length
    ? doctor.availability.workingDays
    : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const languages = doctor.languages?.length ? doctor.languages : ["English"];
  const reviews = doctor.reviews || [];

  const stats = [
    { label: t("experience"), value: `${doctor.experience} ${t("yearsExperience")}` },
    { label: t("rating"), value: `${doctor.rating} (${doctor.totalReviews || reviews.length} reviews)` },
    { label: t("qualification"), value: doctor.qualification },
  ];

  return (
    <div className={isPatient ? "" : "container section"}>
      <Link to={doctorsPath} className="back-link">
        <Icon name="arrowLeft" size={18} /> {t("backToDoctors")}
      </Link>

      <div className="profile-layout">
        <section className="card profile-main">
          <header className="profile-head">
            <DoctorAvatar doctor={doctor} size="lg" />
            <div>
              <span className="badge badge-success">
                <Icon name="check" size={13} /> {t("verifiedDoctor")}
              </span>
              <h1>{doctor.name}</h1>
              <p className="doctor-specialty">{doctor.specialization}</p>
            </div>
          </header>

          <dl className="stat-tiles">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>

          {doctor.bio && (
            <>
              <h2 className="subheading">Professional Biography</h2>
              <p className="muted">{doctor.bio}</p>
            </>
          )}

          <h2 className="subheading">{t("aboutDoctor")}</h2>
          <ul className="meta-list meta-list-lg">
            {doctor.hospital && (
              <li>
                <Icon name="hospital" size={20} />
                <span>
                  <small>{t("hospital")}</small>
                  {doctor.hospital}
                </span>
              </li>
            )}
            {(doctor.clinicAddress || doctor.location) && (
              <li>
                <Icon name="pin" size={20} />
                <span>
                  <small>{t("location")}</small>
                  {doctor.clinicAddress || doctor.location}
                </span>
              </li>
            )}
            <li>
              <Icon name="globe" size={20} />
              <span>
                <small>Languages</small>
                {languages.join(", ")}
              </span>
            </li>
            <li>
              <Icon name="calendar" size={20} />
              <span>
                <small>Available Days</small>
                {workingDays.join(", ")}
              </span>
            </li>
          </ul>

          <h2 className="subheading">{t("availableSlots")}</h2>
          {doctor.availableSlots?.length > 0 ? (
            <ul className="slot-list">
              {doctor.availableSlots.map((slot) => (
                <li className="slot" key={slot}>
                  <Icon name="clock" size={15} /> {slot}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t("noSlotsListed")}</p>
          )}

          <h2 className="subheading">Patient Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="muted">No patient reviews yet.</p>
          ) : (
            <ul className="appointment-list">
              {reviews.map((rev) => (
                <li key={rev._id} className="prescription-box">
                  <div className="appointment-title">
                    <strong>{rev.patient?.name || "Patient"}</strong>
                    <span className="badge badge-soft">
                      <Icon name="star" size={13} className="icon-star" /> {rev.rating}/5
                    </span>
                  </div>
                  {rev.comment && <p className="muted">{rev.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="card booking-card">
          <p className="muted">{t("consultationFee")}</p>
          <p className="price">{formatCurrency(doctor.consultationFee)}</p>
          <Link to={bookPath} className="btn btn-primary btn-block btn-lg">
            <Icon name="calendar" size={20} /> {t("bookYourAppointment")}
          </Link>
          <Link to={doctorsPath} className="btn btn-ghost btn-block">
            {t("browseOtherDoctors")}
          </Link>
        </aside>
      </div>
    </div>
  );
}

export default DoctorProfile;
