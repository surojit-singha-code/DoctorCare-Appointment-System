const MAP = {
  Pending: { label: "Pending", cls: "badge-warning" },
  Confirmed: { label: "Confirmed", cls: "badge-info" },
  Upcoming: { label: "Upcoming", cls: "badge-info" },
  Completed: { label: "Completed", cls: "badge-success" },
  Cancelled: { label: "Cancelled", cls: "badge-muted" },
  Rejected: { label: "Rejected", cls: "badge-danger" },
  Approved: { label: "Approved", cls: "badge-success" },
  Published: { label: "Published", cls: "badge-success" },
  Reported: { label: "Reported", cls: "badge-warning" },
  Hidden: { label: "Hidden", cls: "badge-muted" },
  Active: { label: "Active", cls: "badge-success" },
  Inactive: { label: "Inactive", cls: "badge-danger" },
};

export default function StatusBadge({ status }) {
  const cfg = MAP[status] || { label: status, cls: "badge-muted" };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}
