import { useEffect, useMemo, useState } from "react";
import ConfirmDialog from "../../components/ConfirmDialog";
import Modal from "../../components/Modal";
import StateMessage, { Spinner } from "../../components/StateMessage";
import StatusBadge from "../../components/StatusBadge";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import { cancelAdminAppointment, getAdminOverview } from "../../services/adminService";
import { formatCurrency, formatDate, getErrorMessage } from "../../utils/format";

export default function AdminAppointments() {
  usePageTitle("Appointment Management");
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [detail, setDetail] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [busy, setBusy] = useState(false);

  const [tick, setTick] = useState(0);
  const load = () => {
    setLoading(true);
    setTick((n) => n + 1);
  };

  useEffect(() => {
    let active = true;
    getAdminOverview()
      .then((data) => {
        if (active) setAppointments(data.appointments || []);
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

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      const matchSearch =
        !q ||
        (a.patient?.name || "").toLowerCase().includes(q) ||
        (a.doctor?.name || "").toLowerCase().includes(q);
      const matchDate = !dateFilter || a.date === dateFilter;
      const matchStatus = !statusFilter || a.status === statusFilter;
      return matchSearch && matchDate && matchStatus;
    });
  }, [appointments, search, dateFilter, statusFilter]);

  const handleCancel = async (reason) => {
    if (!cancelling) return;
    setBusy(true);
    try {
      await cancelAdminAppointment(cancelling._id, reason);
      toast.success("Appointment cancelled");
      setCancelling(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to cancel appointment"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Appointment Management</h1>
        <p className="muted">Monitor all platform bookings, statuses, and administrative cancellations.</p>
      </div>

      <div className="card filter-bar">
        <input
          type="search"
          placeholder="Search by patient or doctor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {["Pending", "Confirmed", "Upcoming", "Completed", "Cancelled", "Rejected"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <StateMessage icon="calendar" title="No appointments match filters" />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date & Time</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => {
                const isActive = ["Pending", "Confirmed", "Upcoming"].includes(a.status);
                return (
                  <tr key={a._id}>
                    <td><strong>{a.patient?.name}</strong></td>
                    <td>{a.doctor?.name}<br /><small className="muted">{a.doctor?.specialization}</small></td>
                    <td>{formatDate(a.date)}<br /><small className="muted">{a.time}</small></td>
                    <td>{formatCurrency(a.consultationFee || a.doctor?.consultationFee)}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setDetail(a)}>
                          Details
                        </button>
                        {isActive && (
                          <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setCancelling(a)}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(detail)} title="Appointment Details" onClose={() => setDetail(null)}>
        {detail && (
          <div className="prescription-box">
            <p><strong>Patient:</strong> {detail.patient?.name}</p>
            <p><strong>Doctor:</strong> {detail.doctor?.name} ({detail.doctor?.specialization})</p>
            <p><strong>Date & Time:</strong> {formatDate(detail.date)} at {detail.time}</p>
            <p><strong>Status:</strong> <StatusBadge status={detail.status} /></p>
            {detail.reason && <p><strong>Reason:</strong> {detail.reason}</p>}
            {detail.cancellationReason && (
              <p><strong>Cancellation Reason:</strong> {detail.cancellationReason} (by {detail.cancelledBy || "user"})</p>
            )}
            {detail.rejectionReason && <p><strong>Rejection Reason:</strong> {detail.rejectionReason}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelling)}
        title="Cancel appointment administratively?"
        text={`Cancel ${cancelling?.patient?.name}'s appointment with ${cancelling?.doctor?.name} on ${cancelling?.date} at ${cancelling?.time}?`}
        confirmLabel="Cancel Appointment"
        requireReason
        reasonLabel="Administrative cancellation reason"
        busy={busy}
        onConfirm={handleCancel}
        onClose={() => setCancelling(null)}
      />
    </div>
  );
}
