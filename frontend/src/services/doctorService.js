import api from "./api";

export const getDoctors = async (params = {}) =>
  (await api.get("/doctors", { params })).data;

export const getDoctorById = async (id) =>
  (await api.get(`/doctors/${id}`)).data;

export const getDoctorSlotsForDate = async (id, date) =>
  (await api.get(`/doctors/${id}/slots`, { params: { date } })).data;
