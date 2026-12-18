import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BRAND } from "../constants/brand";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { languages } from "../i18n";
import { getNotifications } from "../services/notificationService";
import { getInitials } from "../utils/format";
import Icon from "./Icons";

function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "mousedown" && ref.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const current = languages.find((l) => l.code === language);

  return (
    <div className="language-menu" ref={ref}>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language")}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="globe" size={17} />
        <span className="lang-label">{current?.name}</span>
      </button>
      {open && (
        <ul className="menu-popover" role="listbox" aria-label={t("language")}>
          {languages.map((item) => (
            <li key={item.code} role="option" aria-selected={item.code === language}>
              <button
                type="button"
                className={item.code === language ? "active" : ""}
                onClick={() => {
                  setLanguage(item.code);
                  setOpen(false);
                }}
              >
                {item.name}
                {item.code === language && <Icon name="check" size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function DashboardShell({ roleTheme, roleLabel, navItems, notificationsPath, homePath }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [openAt, setOpenAt] = useState(null);
  const drawerOpen = openAt === pathname;
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    getNotifications()
      .then((d) => {
        if (active) setUnreadCount(d.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  return (
    <div className="dash-shell" data-role={roleTheme}>
      {drawerOpen && (
        <div
          className="dash-backdrop"
          aria-hidden="true"
          onClick={() => setOpenAt(null)}
        />
      )}

      <aside className={`dash-sidebar ${drawerOpen ? "open" : ""}`} aria-label={`${roleLabel} navigation`}>
        <div className="dash-brand">
          <Link to={homePath} className="brand" aria-label={BRAND.appName} title={BRAND.appName}>
            <span className="brand-mark">
              <Icon name="logo" size={18} />
            </span>
            <span className="brand-text">
              <span className="brand-name">{BRAND.shortName}</span>
              <small>{roleLabel}</small>
            </span>
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-icon dash-close-mobile"
            aria-label="Close navigation"
            onClick={() => setOpenAt(null)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="dash-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `dash-nav-link ${isActive ? "active" : ""}`}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
              {item.to === notificationsPath && unreadCount > 0 && (
                <span className="nav-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          <button type="button" className="dash-nav-link dash-logout" onClick={logout}>
            <Icon name="logout" size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon dash-menu-btn"
              aria-label="Open navigation"
              onClick={() => setOpenAt(pathname)}
            >
              <Icon name="menu" size={20} />
            </button>
            <span className="dash-portal-pill">{roleLabel}</span>
          </div>

          <div className="dash-topbar-right">
            <LanguageSwitcher />
            <Link
              to={notificationsPath}
              className="btn btn-ghost btn-icon dash-bell"
              aria-label="Notifications"
              title="Notifications"
            >
              <Icon name="bell" size={19} />
              {unreadCount > 0 && <span className="bell-dot">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </Link>
            <div className="dash-user-chip" title={user?.email}>
              <span className="dash-avatar">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name} />
                ) : (
                  getInitials(user?.name || "U")
                )}
              </span>
              <span className="dash-user-meta">
                <strong>{user?.name}</strong>
                <small>{user?.role === "user" ? "Patient" : user?.role}</small>
              </span>
            </div>
          </div>
        </header>

        <main id="main" className="dash-content">
          <Outlet />
        </main>

        <footer className="dash-footer">
          © {new Date().getFullYear()} {BRAND.appName} · Developed by Surojit Singha, Soumi Bera
        </footer>
      </div>
    </div>
  );
}
