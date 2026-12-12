import { Link } from "react-router-dom";
import StateMessage from "../components/StateMessage";
import { useLanguage } from "../hooks/useLanguage";
import { usePageTitle } from "../hooks/usePageTitle";

function NotFound() {
  const { t } = useLanguage();
  usePageTitle(t("pageNotFound"));

  return (
    <div className="container section">
      <StateMessage
        icon="search"
        title={t("pageNotFound")}
        text={t("pageNotFoundText")}
        action={
          <Link to="/" className="btn btn-primary">
            {t("backHome")}
          </Link>
        }
      />
    </div>
  );
}

export default NotFound;
