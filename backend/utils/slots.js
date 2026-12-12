const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SLOT_REGEX = /^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/;
const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function todayISO() {
  return new Date(Date.now() + 19800000).toISOString().slice(0, 10); // IST
}

function getDayShortName(isoDate) {
  const [year, month, day] = String(isoDate).split("-").map(Number);
  if (!year || !month || !day) return "";
  const dt = new Date(Date.UTC(year, month - 1, day));
  return DAY_NAMES[dt.getUTCDay()];
}

function toMinutes24(hhmm) {
  if (!HHMM_REGEX.test(hhmm || "")) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function slotToMinutes(slot) {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(String(slot || "").trim());
  if (!match) return null;
  let h = Number(match[1]) % 12;
  if (match[3] === "PM") h += 12;
  return h * 60 + Number(match[2]);
}

function minutesToSlot(totalMins) {
  const h24 = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function isPastSlot(date, time) {
  const mins = slotToMinutes(time);
  if (mins === null) return false;
  const hour = String(Math.floor(mins / 60)).padStart(2, "0");
  const min = String(mins % 60).padStart(2, "0");
  return new Date(`${date}T${hour}:${min}:00+05:30`) < new Date();
}

function generateSlotsFromSchedule({
  startTime = "09:00",
  endTime = "18:00",
  slotDuration = 30,
  breakStart = "",
  breakEnd = "",
}) {
  const start = toMinutes24(startTime);
  const end = toMinutes24(endTime);
  const dur = Number(slotDuration);
  if (start === null || end === null || start >= end || ![15, 20, 30, 45, 60].includes(dur)) {
    return null;
  }

  const bStart = toMinutes24(breakStart);
  const bEnd = toMinutes24(breakEnd);
  const hasBreak = bStart !== null && bEnd !== null && bStart < bEnd;

  const slots = [];
  for (let cur = start; cur + dur <= end; cur += dur) {
    if (hasBreak && cur < bEnd && cur + dur > bStart) {
      continue;
    }
    slots.push(minutesToSlot(cur));
  }
  return slots;
}

/**
 * Computes effective bookable slots and unavailable reasons for a doctor on a given ISO date.
 */
function getDoctorDateAvailability(doctor, date) {
  const baseSlots = doctor.availableSlots || [];
  const av = doctor.availability || {};
  const workingDays = av.workingDays?.length ? av.workingDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const holidays = av.holidays || [];
  const blockedForDate = (av.blockedSlots || [])
    .filter((b) => b.date === date)
    .map((b) => b.time);

  const dayName = getDayShortName(date);
  const isHoliday = holidays.includes(date);
  const isWorkingDay = workingDays.includes(dayName);

  if (isHoliday || !isWorkingDay) {
    return {
      isAvailableOnDate: false,
      reason: isHoliday ? "Doctor is on holiday on this date" : `Doctor does not consult on ${dayName}`,
      slots: baseSlots,
      blockedSlots: baseSlots,
    };
  }

  return {
    isAvailableOnDate: true,
    reason: "",
    slots: baseSlots,
    blockedSlots: blockedForDate,
  };
}

module.exports = {
  DAY_NAMES,
  SLOT_REGEX,
  HHMM_REGEX,
  todayISO,
  getDayShortName,
  slotToMinutes,
  isPastSlot,
  generateSlotsFromSchedule,
  getDoctorDateAvailability,
};
