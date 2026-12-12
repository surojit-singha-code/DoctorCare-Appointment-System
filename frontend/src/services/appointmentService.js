import api from "./api";

export const createAppointment = async (payload) =>
  (await api.post("/appointments", payload)).data;

export const getMyAppointments = async () =>
  (await api.get("/appointments/my")).data;

export const getAppointmentById = async (id) =>
  (await api.get(`/appointments/${id}`)).data;

export const getBookedSlots = async (doctorId, date) =>
  (await api.get("/appointments/booked-slots", { params: { doctorId, date } })).data;

export const cancelAppointment = async (id, reason = "") =>
  (await api.put(`/appointments/${id}/cancel`, { reason })).data;

export const rescheduleAppointment = async (id, payload) =>
  (await api.put(`/appointments/${id}/reschedule`, payload)).data;
