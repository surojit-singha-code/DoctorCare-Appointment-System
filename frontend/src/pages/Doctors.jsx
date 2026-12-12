import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import DoctorCard from "../components/DoctorCard";
import Icon from "../components/Icons";
import StateMessage, { DoctorGridSkeleton } from "../components/StateMessage";
import { useAuth } from "../hooks/useAuth";
import { useDoctors } from "../hooks/useDoctors";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Doctors() {
  const { t } = useLanguage();
  usePageTitle(t("findDoctors"));
  const { user } = useAuth();
  const isPatientPortal = user?.role === "user";
  const { doctors, loading, error, retry } = useDoctors();
  const [params, setParams] = useSearchParams();

  const search = params.get("search") || "";
  const specialty = params.get("specialty") || "";
  const minExp = params.get("minExp") || "";
  const maxFee = params.get("maxFee") || "";
  const day = params.get("day") || "";
  const sortBy = params.get("sort") || "rating";

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const specialties = useMemo(
    () => [...new Set(doctors.map((doctor) => doctor.specialization))].sort(),
    [doctors]
  );

  const visibleDoctors = useMemo(() => {
    const term = search.trim().toLowerCase();

    const filtered = doctors.filter((doctor) => {
      const matchesSpecialty = !specialty || doctor.specialization === specialty;
      const matchesSearch =
        !term ||
        doctor.name.toLowerCase().includes(term) ||
        doctor.specialization.toLowerCase().includes(term) ||
        (doctor.hospital || "").toLowerCase().includes(term) ||
        (doctor.location || "").toLowerCase().includes(term);
      const matchesExp = !minExp || (doctor.experience || 0) >= Number(minExp);
      const matchesFee = !maxFee || (doctor.consultationFee || 0) <= Number(maxFee);
      const workingDays = doctor.availability?.workingDays?.length
        ? doctor.availability.workingDays
        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const matchesDay = !day || workingDays.includes(day);
      return matchesSpecialty && matchesSearch && matchesExp && matchesFee && matchesDay;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "experience") return (b.experience || 0) - (a.experience || 0);
      if (sortBy === "fee_asc") return (a.consultationFee || 0) - (b.consultationFee || 0);
      if (sortBy === "fee_desc") return (b.consultationFee || 0) - (a.consultationFee || 0);
      return (b.rating || 0) - (a.rating || 0);
    });
  }, [doctors, search, specialty, minExp, maxFee, day, sortBy]);

  const hasFilters = Boolean(search || specialty || minExp || maxFee || day);

  const content = (
    <>
      {!loading && !error && (
        <div className="card filter-bar">
          <input
            type="search"
            value={search}
            onChange={(e) => updateParam("search", e.target.value)}
            placeholder={t("searchDoctor")}
            aria-label={t("searchDoctor")}
          />
          <select
            aria-label="Filter by specialization"
            value={specialty}
            onChange={(e) => updateParam("specialty", e.target.value)}
          >
            <option value="">{t("allSpecialties")}</option>
            {specialties.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <select
            aria-label="Minimum experience"
            value={minExp}
            onChange={(e) => updateParam("minExp", e.target.value)}
          >
            <option value="">Any experience</option>
            <option value="5">5+ years</option>
            <option value="10">10+ years</option>
            <option value="15">15+ years</option>
          </select>
          <select
            aria-label="Maximum consultation fee"
            value={maxFee}
            onChange={(e) => updateParam("maxFee", e.target.value)}
          >
            <option value="">Any fee</option>
            <option value="600">Up to ₹600</option>
            <option value="800">Up to ₹800</option>
            <option value="1000">Up to ₹1,000</option>
          </select>
          <select
            aria-label="Available day"
            value={day}
            onChange={(e) => updateParam("day", e.target.value)}
          >
            <option value="">Any day</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                Available {d}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort doctors"
            value={sortBy}
            onChange={(e) => updateParam("sort", e.target.value)}
          >
            <option value="rating">Sort: Highest Rating</option>
            <option value="experience">Sort: Most Experienced</option>
            <option value="fee_asc">Sort: Fee Low to High</option>
            <option value="fee_desc">Sort: Fee High to Low</option>
          </select>
        </div>
      )}

      {!loading && !error && doctors.length > 0 && (
        <div className="page-title-row" style={{ marginBottom: "0.75rem" }}>
          <p className="result-count" style={{ marginBlock: 0 }} aria-live="polite">
            {visibleDoctors.length} {t("doctorsCount")}
          </p>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setParams({}, { replace: true })}
            >
              {t("clearFilters")}
            </button>
          )}
        </div>
      )}

      {loading && <DoctorGridSkeleton />}

      {error && (
        <StateMessage
          icon="alert"
          tone="error"
          title={t("errorTitle")}
          text={t("loadDoctorsError")}
          action={
            <button type="button" className="btn btn-primary" onClick={retry}>
              {t("tryAgain")}
            </button>
          }
        />
      )}

      {!loading && !error && doctors.length === 0 && (
        <StateMessage title={t("noDoctorFound")} text={t("noDoctorsYet")} />
      )}

      {!loading && !error && doctors.length > 0 && visibleDoctors.length === 0 && (
        <StateMessage
          icon="search"
          title={t("noDoctorFound")}
          text={t("tryAnotherDoctor")}
          action={
            hasFilters && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setParams({}, { replace: true })}
              >
                {t("clearFilters")}
              </button>
            )
          }
        />
      )}

      {visibleDoctors.length > 0 && (
        <div className="doctor-grid">
          {visibleDoctors.map((doctor) => (
            <DoctorCard key={doctor._id} doctor={doctor} />
          ))}
        </div>
      )}
    </>
  );

  if (isPatientPortal) {
    return (
      <div>
        <div className="page-title">
          <h1>{t("findDoctor")}</h1>
          <p className="muted">{t("findTrusted")}</p>
        </div>
        {content}
      </div>
    );
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>{t("findDoctor")}</h1>
          <p className="lead">{t("findTrusted")}</p>
          <div className="search-bar" role="search">
            <Icon name="search" size={20} />
            <input
              type="search"
              value={search}
              onChange={(event) => updateParam("search", event.target.value)}
              placeholder={t("searchDoctor")}
              aria-label={t("searchDoctor")}
            />
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">{content}</div>
      </section>
    </>
  );
}

export default Doctors;
