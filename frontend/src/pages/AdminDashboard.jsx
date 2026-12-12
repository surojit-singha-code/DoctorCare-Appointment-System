import { useEffect, useState } from "react";
import { BRAND } from "../constants/brand";
import { usePageTitle } from "../hooks/usePageTitle";
import api from "../services/api";
import { Spinner } from "../components/StateMessage";
import { formatDate, getErrorMessage } from "../utils/format";

const EMPTY = { name: "", specialization: "", hospital: "", consultationFee: "", availableSlots: "" };

export default function AdminDashboard() {
  usePageTitle("Admin Dashboard");
  const [data, setData] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [tab, setTab] = useState("Doctors");
  const [msg, setMsg] = useState("");
  const fail = (e) => setMsg(getErrorMessage(e, "Something went wrong"));
  const load = () => api.get("/admin/overview").then((r) => setData(r.data)).catch(fail);
  useEffect(() => { load(); }, []);

  if (!data) return <div className="container section">{msg || <Spinner />}</div>;

  const add = (e) => {
    e.preventDefault();
    api.post("/doctors", { ...form, consultationFee: Number(form.consultationFee) || 500, availableSlots: form.availableSlots.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean) })
      .then(() => { setForm(EMPTY); setMsg("Doctor added"); load(); }).catch(fail);
  };
  const remove = (id) => {
    if (window.confirm("Remove this doctor?")) api.delete(`/admin/doctors/${id}`).then(load).catch(fail);
  };
  const cancel = (id) => {
    if (window.confirm("Cancel this appointment?")) api.put(`/admin/appointments/${id}/cancel`).then(() => { setMsg("Appointment cancelled"); load(); }).catch(fail);
  };
  const rows = {
    Doctors: data.doctors.map((d) => [d._id, d.name, `${d.specialization} · ${d.hospital}`]),
    Users: data.users.map((u) => [u._id, u.name, `${u.email} · ${u.role === "user" ? "patient" : u.role}`]),
    Appointments: data.appointments.map((a) => [a._id, `${a.patient?.name} → ${a.doctor?.name}`, `${formatDate(a.date)}, ${a.time} · ${a.status}`, a.status === "Upcoming"]),
  };

  return (
    <div className="container section">
      <div className="page-title"><h1>Admin Dashboard</h1><p className="muted">{BRAND.appName}</p></div>
      {msg && <div className="alert alert-info" role="status">{msg}</div>}
      <div className="tabs" role="tablist">
        {Object.keys(rows).map((n) => (
          <button key={n} type="button" role="tab" aria-selected={tab === n} className={tab === n ? "active" : ""} onClick={() => setTab(n)}>{n}<span className="tab-count">{rows[n].length}</span></button>
        ))}
      </div>
      {tab === "Doctors" && (
        <form className="card form-stack" onSubmit={add}>
          {Object.keys(EMPTY).map((k) => (
            <input key={k} aria-label={k} required={k === "name" || k === "specialization"} placeholder={k === "availableSlots" ? "Slots, e.g. 10:00 AM, 4:00 PM" : k} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          ))}
          <button className="btn btn-primary">Add doctor</button>
        </form>
      )}
      <ul className="appointment-list">
        {rows[tab].map(([id, title, sub, open]) => (
          <li key={id} className="card appointment">
            <div className="appointment-body"><h3>{title}</h3><p>{sub}</p></div>
            {open && <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => cancel(id)}>Cancel</button>}
            {tab === "Doctors" && <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => remove(id)}>Remove</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
