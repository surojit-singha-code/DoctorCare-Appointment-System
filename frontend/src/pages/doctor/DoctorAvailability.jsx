import { useEffect, useState } from "react";
import Icon from "../../components/Icons";
import { Spinner } from "../../components/StateMessage";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useToast } from "../../hooks/useToast";
import {
  blockDoctorSlot,
  getDoctorAvailability,
  unblockDoctorSlot,
  updateDoctorAvailability,
} from "../../services/doctorPortalService";
import { formatDate, getErrorMessage, todayISO } from "../../utils/format";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function DoctorAvailability() {
  usePageTitle("Availability & Schedule");
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [workingDays, setWorkingDays] = useState(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [slotDuration, setSlotDuration] = useState(30);
  const [breakStart, setBreakStart] = useState("13:00");
  const [breakEnd, setBreakEnd] = useState("14:00");
  const [consultationFee, setConsultationFee] = useState(500);
  const [holidays, setHolidays] = useState([]);
  const [newHoliday, setNewHoliday] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [blockedSlots, setBlockedSlots] = useState([]);
  const [blockForm, setBlockForm] = useState({ date: "", time: "", reason: "" });

  useEffect(() => {
    let active = true;
    getDoctorAvailability()
      .then((data) => {
        if (!active) return;
        const av = data.availability || {};
        setWorkingDays(av.workingDays?.length ? av.workingDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
        setStartTime(av.startTime || "09:00");
        setEndTime(av.endTime || "18:00");
        setSlotDuration(av.slotDuration || 30);
        setBreakStart(av.breakStart || "");
        setBreakEnd(av.breakEnd || "");
        setConsultationFee(data.consultationFee ?? 500);
        setHolidays(av.holidays || []);
        setAvailableSlots(data.availableSlots || []);
        setBlockedSlots(av.blockedSlots || []);
        if (data.availableSlots?.length) {
          setBlockForm((p) => ({ ...p, time: p.time || data.availableSlots[0] }));
        }
      })
      .catch((err) => {
        if (active) toast.error(getErrorMessage(err, "Failed to load availability"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const toggleDay = (day) => {
    setWorkingDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const addHoliday = () => {
    if (!newHoliday) return;
    if (!holidays.includes(newHoliday)) setHolidays((prev) => [...prev, newHoliday].sort());
    setNewHoliday("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateDoctorAvailability({
        workingDays,
        startTime,
        endTime,
        slotDuration: Number(slotDuration),
        breakStart,
        breakEnd,
        holidays,
        consultationFee: Number(consultationFee),
      });
      setAvailableSlots(res.availableSlots || []);
      toast.success(res.message || "Schedule updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update schedule"));
    } finally {
      setSaving(false);
    }
  };

  const handleBlockSlot = async (e) => {
    e.preventDefault();
    if (!blockForm.date || !blockForm.time) return;
    try {
      const res = await blockDoctorSlot(blockForm);
      setBlockedSlots(res.blockedSlots || []);
      setBlockForm((p) => ({ ...p, date: "", reason: "" }));
      toast.success("Time slot blocked");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not block slot"));
    }
  };

  const handleUnblock = async (b) => {
    try {
      const res = await unblockDoctorSlot({ date: b.date, time: b.time });
      setBlockedSlots(res.blockedSlots || []);
      toast.success("Slot unblocked");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to unblock slot"));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="page-title">
        <h1>Availability & Schedule</h1>
        <p className="muted">Configure working days, hours, slot duration, breaks, holidays, and blocked slots.</p>
      </div>

      <div className="dash-grid-2">
        <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleSave}>
          <h2>Working Schedule</h2>
          <div className="field">
            <label>Working Days</label>
            <div className="day-chips">
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${workingDays.includes(d) ? "active" : ""}`}
                  onClick={() => toggleDay(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="s-start">Start Time</label>
              <input id="s-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="s-end">End Time</label>
              <input id="s-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="s-dur">Slot Duration</label>
              <select id="s-dur" value={slotDuration} onChange={(e) => setSlotDuration(Number(e.target.value))}>
                {[15, 20, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>{m} minutes</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="s-fee">Consultation Fee (₹)</label>
              <input id="s-fee" type="number" min="0" value={consultationFee} onChange={(e) => setConsultationFee(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-bstart">Break Start (Optional)</label>
              <input id="s-bstart" type="time" value={breakStart} onChange={(e) => setBreakStart(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="s-bend">Break End (Optional)</label>
              <input id="s-bend" type="time" value={breakEnd} onChange={(e) => setBreakEnd(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="s-hol">Holidays / Unavailable Dates</label>
            <div className="table-actions">
              <input id="s-hol" type="date" min={todayISO()} value={newHoliday} onChange={(e) => setNewHoliday(e.target.value)} />
              <button type="button" className="btn btn-outline btn-sm" onClick={addHoliday}>Add Holiday</button>
            </div>
            {holidays.length > 0 && (
              <div className="chip-row" style={{ marginTop: "0.5rem" }}>
                {holidays.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className="chip"
                    onClick={() => setHolidays((prev) => prev.filter((x) => x !== h))}
                    title="Click to remove"
                  >
                    {formatDate(h)} ×
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Schedule & Generate Slots"}
          </button>
        </form>

        <div className="form-stack" style={{ marginTop: 0 }}>
          <section className="card panel-card">
            <h2>Active Time Slots ({availableSlots.length})</h2>
            {availableSlots.length === 0 ? (
              <p className="muted">No slots generated yet.</p>
            ) : (
              <ul className="slot-list" style={{ marginTop: "0.75rem" }}>
                {availableSlots.map((s) => (
                  <li key={s} className="slot">
                    <Icon name="clock" size={14} /> {s}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form className="card panel-card form-stack" style={{ marginTop: 0 }} onSubmit={handleBlockSlot}>
            <h2>Block Specific Slot</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="blk-date">Date</label>
                <input id="blk-date" type="date" min={todayISO()} required value={blockForm.date} onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="blk-time">Slot</label>
                <select id="blk-time" required value={blockForm.time} onChange={(e) => setBlockForm({ ...blockForm, time: e.target.value })}>
                  {availableSlots.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="blk-reason">Reason</label>
              <input id="blk-reason" placeholder="e.g. Surgery / Personal break" value={blockForm.reason} onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-outline">Block Time Slot</button>

            {blockedSlots.length > 0 && (
              <ul className="appointment-list" style={{ marginTop: "0.75rem" }}>
                {blockedSlots.map((b, i) => (
                  <li key={`${b.date}-${b.time}-${i}`} className="prescription-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span><strong>{formatDate(b.date)} · {b.time}</strong><br /><small className="muted">{b.reason}</small></span>
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleUnblock(b)}>Unblock</button>
                  </li>
                ))}
              </ul>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
