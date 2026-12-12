import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icons";
import { BRAND } from "../constants/brand";
import { STEPS } from "../constants/steps";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";
import { getPublicInfo } from "../services/publicService";

const BENEFITS = ["why1", "why2", "why3", "why4", "why5"];

function About() {
  const { t } = useLanguage();
  const { user } = useAuth();
  usePageTitle(t("about"));
  const [info, setInfo] = useState(null);

  useEffect(() => {
    getPublicInfo().then(setInfo).catch(() => {});
  }, []);

  const isPortal = user?.role === "user" || user?.role === "doctor";

  return (
    <div className={isPortal ? "" : "container section"}>
      <div className="page-title">
        <h1>{t("about")} {BRAND.appName}</h1>
        <p className="muted">{t("aboutSubtitle")}</p>
      </div>

      <div className="about-grid">
        <article className="card prose-card">
          <h2>{t("missionTitle")}</h2>
          <p>{t("missionText")}</p>
          <p className="muted">
            <strong>Services:</strong> Verified doctor discovery, real-time slot scheduling,
            digital prescriptions, medical record management, and multi-language healthcare access.
          </p>
        </article>

        <article className="card prose-card">
          <h2>{t("whyTitle")}</h2>
          <ul className="check-list">
            {BENEFITS.map((key) => (
              <li key={key}>
                <span className="check-dot">
                  <Icon name="check" size={14} />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </article>

        <article className="card prose-card">
          <h2>Contact & Support</h2>
          <p>
            <strong>Support Email:</strong> {info?.supportEmail || "support@doctorcare.in"}
          </p>
          <p>
            <strong>Helpline:</strong> {info?.supportPhone || "+91 1800-120-4500"}
          </p>
          <p>
            <strong>Supported Languages:</strong>{" "}
            {(info?.supportedLanguages || ["English", "Bengali", "Hindi", "Marathi"]).join(", ")}
          </p>
        </article>

        <article className="card prose-card">
          <h2>Emergency Information</h2>
          <p>{t("emergencyBannerText")}</p>
          <div className="table-actions">
            <a href="tel:112" className="btn btn-danger btn-sm">
              <Icon name="phone" size={16} /> Call 112
            </a>
            {user?.role !== "doctor" && (
              <Link
                to={user?.role === "user" ? "/patient/emergency" : "/emergency"}
                className="btn btn-outline btn-sm"
              >
                Emergency Helplines
              </Link>
            )}
          </div>
        </article>
      </div>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="section-head">
          <h2>{t("howItWorks")}</h2>
        </div>
        <ol className="steps">
          {STEPS.map((step, index) => (
            <li className="card step" key={step.title}>
              <span className="step-number">{index + 1}</span>
              <span className="step-icon">
                <Icon name={step.icon} size={24} />
              </span>
              <h3>{t(step.title)}</h3>
              <p>{t(step.text)}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default About;
