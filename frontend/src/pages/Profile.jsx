import { useEffect, useState } from "react";
import { usePageTitle } from "../hooks/usePageTitle";
import api from "../services/api";
import { getErrorMessage } from "../utils/format";

const FIELDS = { age: "Age", height: "Height (cm)", weight: "Weight (kg)", bloodGroup: "Blood group", address: "Address" };

export default function Profile() {
  usePageTitle("My Profile");
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState("");
  const fail = (e) => setMsg(getErrorMessage(e, "Something went wrong"));
  useEffect(() => { api.get("/profile").then((r) => setForm(r.data)).catch(fail); }, []);

  const save = (e) => {
    e.preventDefault();
    api.put("/profile", form).then(() => setMsg("Profile saved")).catch(fail);
  };
  const clear = () => {
    if (window.confirm("Delete your profile details?")) api.delete("/profile").then(() => { setForm({}); setMsg("Profile deleted"); }).catch(fail);
  };

  return (
    <div className="container section">
      <div className="page-title"><h1>My Profile</h1></div>
      {msg && <div className="alert alert-info" role="status">{msg}</div>}
      <form className="card form-stack confirmation" onSubmit={save}>
        {Object.entries(FIELDS).map(([k, label]) => (
          <label key={k}>{label}
            <input name={k} type={["age", "height", "weight"].includes(k) ? "number" : "text"} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </label>
        ))}
        <button className="btn btn-primary">Save</button>
        <button type="button" className="btn btn-outline-danger" onClick={clear}>Delete details</button>
      </form>
    </div>
  );
}
