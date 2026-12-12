import { useEffect, useState } from "react";
import { BRAND } from "../constants/brand";
import { usePageTitle } from "../hooks/usePageTitle";
import api from "../services/api";
import { Spinner } from "../components/StateMessage";
import { formatDate, getErrorMessage, todayISO } from "../utils/format";

export default function DoctorDashboard() {
  usePageTitle("Doctor Dashboard");
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("All");
  const [slots, setSlots] = useState("");
  const [msg, setMsg] = useState("");
  const fail = (e) => setMsg(getErrorMessage(e, "Something went wrong"));
  const load = () => api.get("/appointments/doctor").then(({ data }) => {
    setData(data);
    setSlots(data.doctor.availableSlots.join(", "));
  }).catch(fail);
  useEffect(() => { load(); }, []);

  if (!data) return <div className="container section">{msg || <Spinner />}</div>;

  const setStatus = (id, status) => {
    if (window.confirm(`Mark as ${status}?`)) api.put(`/appointments/${id}/status`, { status }).then(load).catch(fail);
  };
  const saveSlots = () => api.put("/doctors/me/slots", { slots: slots.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) })
    .then(() => setMsg("Slots saved")).catch(fail);
  const list = data.appointments.filter((a) => tab === "All" || (tab === "Today" ? a.date === todayISO() : a.status === tab));

  return (
    <div className="container section">
      <div className="page-title"><h1>{data.doctor.name}</h1><p className="muted">Doctor Dashboard · {BRAND.appName}</p></div>
      {msg && <div className="alert alert-info" role="status">{msg}</div>}
      <div className="card confirmation-actions">
        <label htmlFor="slots">Available slots (comma separated)</label>
        <input id="slots" value={slots} onChange={(e) => setSlots(e.target.value)} />
        <button type="button" className="btn btn-primary btn-sm" onClick={saveSlots}>Save</button>
      </div>
      <div className="tabs" role="tablist">
        {["All", "Today", "Upcoming", "Completed", "Cancelled"].map((n) => (
          <button key={n} type="button" role="tab" aria-selected={tab === n} className={tab === n ? "active" : ""} onClick={() => setTab(n)}>{n}</button>
        ))}
      </div>
      {!list.length && <p className="muted">No appointments here.</p>}
      <ul className="appointment-list">
        {list.map((a) => (
          <li key={a._id} className="card appointment">
            <div className="appointment-body">
              <h3>{a.patient?.name}</h3>
              <p>{formatDate(a.date)}, {a.time} · {a.patient?.phone} · {a.status}</p>
              {a.reason && <p className="appointment-reason">{a.reason}</p>}
            </div>
            {a.status === "Upcoming" && (
              <div className="confirmation-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setStatus(a._id, "Completed")}>Complete</button>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setStatus(a._id, "Cancelled")}>Cancel</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
