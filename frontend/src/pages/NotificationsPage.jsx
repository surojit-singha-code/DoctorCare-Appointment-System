import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icons";
import StateMessage, { Spinner } from "../components/StateMessage";
import { usePageTitle } from "../hooks/usePageTitle";
import { useToast } from "../hooks/useToast";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";
import { getErrorMessage } from "../utils/format";

export default function NotificationsPage() {
  usePageTitle("Notifications");
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setError("");
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getNotifications()
      .then((data) => {
        if (!active) return;
        setItems(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Could not load notifications"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  const handleRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to mark read"));
    }
  };

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update notifications"));
    }
  };

  return (
    <div>
      <div className="page-title page-title-row">
        <div>
          <h1>Notifications</h1>
          <p className="muted">
            {unreadCount > 0 ? `${unreadCount} unread notification(s)` : "You are all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleReadAll}>
            <Icon name="check" size={16} /> Mark all read
          </button>
        )}
      </div>

      {loading && <Spinner />}
      {error && (
        <StateMessage
          icon="alert"
          tone="error"
          title="Could not load notifications"
          text={error}
          action={
            <button type="button" className="btn btn-primary" onClick={load}>
              Try again
            </button>
          }
        />
      )}

      {!loading && !error && items.length === 0 && (
        <StateMessage
          icon="bell"
          title="No notifications yet"
          text="Updates about appointments, prescriptions, and system alerts will appear here."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <ul className="appointment-list">
          {items.map((n) => (
            <li key={n._id} className={`card notif-item ${n.isRead ? "" : "unread"}`}>
              <div>
                <div className="appointment-title">
                  <h3>{n.title}</h3>
                  {!n.isRead && <span className="badge badge-info">New</span>}
                </div>
                <p className="muted" style={{ marginTop: "0.25rem" }}>
                  {n.message}
                </p>
                <small className="muted">
                  {new Date(n.createdAt).toLocaleString("en-IN")}
                </small>
              </div>
              <div className="table-actions">
                {n.link && (
                  <Link to={n.link} className="btn btn-outline btn-sm">
                    View
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleRead(n._id)}
                  >
                    Mark read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
